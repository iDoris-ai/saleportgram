export const sql = (e, q, ...v) => e.DB.prepare(q).bind(...v);
export const one = (e, ...args) => sql(e, ...args).first();
export const all = async (e, ...args) => (await sql(e, ...args).all()).results;
export const run = async (e, ...args) =>
  (await sql(e, ...args).run()).meta.changes;
export const uid = (n = 32) =>
  crypto.randomUUID().replaceAll("-", "").slice(0, n);
export const enc = new TextEncoder();
export const hash = async (s) =>
  Buffer.from(await crypto.subtle.digest("SHA-256", enc.encode(s))).toString(
    "hex",
  );
export const now = () => Math.floor(Date.now() / 1000);
export class Problem extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
export function check(ok, msg = "请求无效", status = 400) {
  if (!ok) throw new Problem(msg, status);
}
export const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function limit(e, id, max, seconds) {
  const result = await one(
    e,
    `INSERT INTO limits VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=CASE WHEN expires<unixepoch() THEN 1 ELSE count+1 END,expires=CASE WHEN expires<unixepoch() THEN excluded.expires ELSE expires END RETURNING count`,
    id,
    now() + seconds,
  );
  check(result.count <= max, "请求过于频繁，请稍后再试", 429);
}
async function key(e) {
  check(e.MASTER_KEY?.length >= 32, "服务器尚未配置托管密钥", 503);
  return crypto.subtle.importKey(
    "raw",
    await crypto.subtle.digest("SHA-256", enc.encode(e.MASTER_KEY)),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(e, id, value) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(id) },
    await key(e),
    enc.encode(value),
  );
  return Buffer.concat([iv, Buffer.from(data)]).toString("base64");
}
export async function open(e, id, cipher) {
  const data = Buffer.from(cipher, "base64");
  return new TextDecoder().decode(
    await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: data.subarray(0, 12),
        additionalData: enc.encode(id),
      },
      await key(e),
      data.subarray(12),
    ),
  );
}
export async function bounded(stream, bytes) {
  const reader = stream?.getReader();
  check(reader);
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > bytes) {
      await reader.cancel();
      check(false, "内容过大", 413);
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
export async function telegram(e, token, method, body = {}) {
  let data;
  try {
    const r = await (e.transport || fetch)(
      `https://api.telegram.org/bot${token}/${method}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(9000),
      },
    );
    data = await r.json();
  } catch {
    throw new Problem("Telegram 连接超时，请稍后重试", 502);
  }
  // A revoked token cannot remove a webhook. Only accept Telegram's explicit rejection.
  if (
    !data.ok &&
    data.error_code === 401 &&
    ["getWebhookInfo", "deleteWebhook"].includes(method)
  ) {
    throw new Problem("Token 已失效", 410);
  }
  check(
    data.ok,
    method === "getMe"
      ? "Token 无效，请检查 BotFather 提供的密钥"
      : "Telegram 暂未接受操作，请检查 Bot 权限与连接",
    502,
  );
  return data.result;
}
export async function session(e, id, kind = "admin", ttl = 86400) {
  const raw = uid();
  await run(
    e,
    "INSERT INTO sessions VALUES(?,?,?,?)",
    await hash(raw),
    id,
    kind,
    now() + ttl,
  );
  return raw;
}
export function money(value) {
  let m = /^(\d{1,8})(?:\.(\d{1,2}))?$/.exec(String(value).trim());
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) || null;
}
export const amount = (p, n = p.price) =>
  n ? `${p.currency} ${(n / 100).toFixed(2)}` : "询价";
export const price = (p) =>
  p.pricing === "ask"
    ? "联系报价"
    : amount(p) + (p.pricing === "from" ? " 起" : "") + " / " + p.unit;
export const mailOn = (e) => !!(e.RESEND_API_KEY && e.MAIL_FROM);
export function validate(p, publish) {
  let out = {};
  for (const field of [
    "payee",
    "store",
    "name",
    "description",
    "delivery",
    "policy",
    "unit",
    "question",
    "contact",
    "category",
    "currency",
    "mode",
    "pricing",
    "price",
    "image",
  ]) {
    const value = String(p[field] ?? "").trim();
    check(
      value.length <=
        ({
          image: 360000,
          description: 1200,
          delivery: 250,
          policy: 250,
          question: 180,
          unit: 12,
        }[field] || 80),
      "商品资料过长，请缩短文字或压缩图片",
    );
    out[field] = value;
  }
  check(
    !out.image ||
      /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/.test(out.image),
    "仅支持 JPEG 图片",
  );
  if (!publish) return out;
  if (out.category !== "digital")
    check(
      out.payee && !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(out.payee),
      "请填写收款账户显示名",
    );
  for (const k of ["name", "store"])
    check(
      !/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(out[k]),
      "名称不能包含控制字符",
    );
  for (const k of [
    "store",
    "name",
    "description",
    "delivery",
    "policy",
    "unit",
  ])
    check(out[k], "请补全商品资料");
  check(
    ["physical", "service", "digital"].includes(out.category) &&
      ["fixed", "from", "ask"].includes(out.pricing) &&
      ["direct", "review"].includes(out.mode) &&
      ["USD", "CNY", "THB", "EUR", "HKD", "SGD", "GBP"].includes(out.currency),
    "请选择有效的分类与计价方式",
  );
  if (out.pricing !== "fixed") out.mode = "review";
  out.price = out.pricing === "ask" ? null : money(out.price);
  check(out.pricing === "ask" || out.price, "请填写有效的价格，最多两位小数");
  return out;
}
