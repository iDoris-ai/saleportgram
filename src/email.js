import { Webhook } from "standardwebhooks";
import {
  one,
  run,
  all,
  amount,
  uid,
  hash,
  now,
  mailOn,
  check,
  bounded,
  limit,
  open,
  seal,
} from "./core.js";
import { context } from "./bot.js";
import { deliver } from "./lifecycle.js";
async function resend(e, path, data, key) {
  const r = await (e.transport || fetch)("https://api.resend.com/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + e.RESEND_API_KEY,
      "Content-Type": "application/json",
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(9000),
  });
  check(r.ok, "邮件服务暂不可用", 502);
  return r.json();
}
export async function verifyEmail(x, st, t, o, state, card) {
  if (!mailOn(x.e)) return x.say("邮件服务未启用。");
  if (st.op === "email") {
    const email = t.toLowerCase();
    if (
      !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) ||
      email.length > 150
    )
      return x.say("请检查邮箱地址。");
    if (
      await one(
        x.e,
        "SELECT 1 FROM blocked_email WHERE address_hash=?",
        await hash(email),
      )
    )
      return x.say("验证邮件暂不可用，请换一个地址。");
    await limit(x.e, "email:" + (await hash(email)), 3, 3600);
    await limit(x.e, "shopmail:" + x.s.id, 30, 3600);
    const code = String(
      (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000,
    );
    try {
      await resend(
        x.e,
        "emails",
        {
          from: x.e.MAIL_FROM,
          to: [email],
          subject: "Saleportgram 邮箱验证",
          text:
            "你的验证码是 " + code + "，10 分钟内有效。若非本人申请，请忽略。",
        },
        uid(),
      );
    } catch {
      return x.say("验证邮件未发出，请稍后再试。");
    }
    await state(x, {
      ...st,
      op: "verify",
      email,
      proof: await hash(code),
      until: now() + 600,
    });
    return x.say("请输入收到的 6 位验证码。");
  }
  await limit(x.e, "verify:" + x.s.id + x.me, 6, 600);
  if (now() > st.until || (await hash(t)) !== st.proof)
    return x.say("验证码不正确或已过期。");
  const next = await one(
    x.e,
    "UPDATE orders SET email=?,version=version+1 WHERE id=? AND shop=? AND person=? AND version=? AND status IN ('待客服确认','待客户确认','待发付款通知') RETURNING *",
    st.email,
    o.id,
    x.s.id,
    x.me,
    o.version,
  );
  if (!next) return x.say("订单已更新，请从 /orders 查看。");
  await run(
    x.e,
    "UPDATE chats SET email=?,state=NULL WHERE shop=? AND person=?",
    st.email,
    x.s.id,
    x.me,
  );
  await card(x, next, x.s.owner, "客户已验证邮箱，发送前请核对。");
  return card(x, next, x.me, "邮箱已验证。");
}
export async function sendMail(x, o, text = null) {
  const id = text ? uid() : o.id + "-" + o.version;
  const payload = await seal(x.e, id, JSON.stringify({ text }));
  await run(
    x.e,
    "INSERT OR IGNORE INTO mailjobs(id,shop,ticket,version,payload) VALUES(?,?,?,?,?)",
    id,
    x.s.id,
    o.id,
    o.version,
    payload,
  );
  if (!text)
    await run(
      x.e,
      "UPDATE orders SET mail='queued' WHERE shop=? AND id=?",
      x.s.id,
      o.id,
    );
}
async function attachment(x, file) {
  const meta = await x.tg("getFile", { file_id: file });
  check(meta.file_path && meta.file_size <= 2000000, "图片过大");
  const res = await (x.e.transport || fetch)(
    `https://api.telegram.org/file/bot${x.token}/${meta.file_path}`,
    { signal: AbortSignal.timeout(8000) },
  );
  check(res.ok, "图片无法下载");
  const bytes = await bounded(res.body, 2000000);
  return { filename: "payment.jpg", content: bytes.toString("base64") };
}
export async function drain(e, shop = null) {
  if (!mailOn(e)) return;
  const jobs = await all(
    e,
    "SELECT * FROM mailjobs WHERE state IN ('queued','sending') AND due<=unixepoch() AND (? IS NULL OR shop=?) ORDER BY due LIMIT 4",
    shop,
    shop,
  );
  for (const j of jobs) {
    if (
      !(await run(
        e,
        "UPDATE mailjobs SET state='sending',due=unixepoch()+120,attempts=attempts+1 WHERE id=? AND due<=unixepoch() AND state IN ('sending','queued')",
        j.id,
      ))
    )
      continue;
    const s = await one(e, "SELECT * FROM shops WHERE id=?", j.shop);
    const o = await one(
      e,
      "SELECT * FROM orders WHERE id=? AND shop=?",
      j.ticket,
      j.shop,
    );
    const { text } = JSON.parse(await open(e, j.id, j.payload));
    if (
      !o?.email ||
      (!text && (o.status !== "待付款" || j.version !== o.version))
    ) {
      await run(e, "UPDATE mailjobs SET state='obsolete' WHERE id=?", j.id);
      continue;
    }
    if (
      await one(
        e,
        "SELECT 1 FROM blocked_email WHERE address_hash=?",
        await hash(o.email),
      )
    ) {
      await run(
        e,
        "UPDATE mailjobs SET state='suppressed',payload=NULL WHERE id=?",
        j.id,
      );
      continue;
    }
    const p = JSON.parse(o.snapshot);
    const x = await context(e, s, "", s.owner);
    let provider = null;
    try {
      const body = {
        from: e.MAIL_FROM,
        to: [o.email],
        subject: `${p.store.replace(/[\r\n]/g, " ")} · ${text ? "店铺回复" : "付款通知"} #${o.id}`,
        text:
          (text ||
            `${p.name} × ${o.quantity}\n${o.quote || p.delivery}\n${o.method} · ${amount(p, o.amount)}\n请核对收款方，收款码见附件。付款备注 ${o.id}。已付请勿重复支付。`) +
          `\n联系店铺 https://t.me/${s.username}`,
      };
      if (e.REPLY_DOMAIN && e.RESEND_WEBHOOK_SECRET)
        body.reply_to = o.reply + "@" + e.REPLY_DOMAIN;
      if (!text) body.attachments = [await attachment(x, o.qr)];
      provider = (await resend(e, "emails", body, j.id)).id;
      check(provider, "未收到邮件回执");
    } catch (err) {
      if (j.attempts < 2) continue;
    }
    const state = provider ? "submitted" : "unknown";
    await run(
      e,
      "UPDATE mailjobs SET state=?,provider=?,payload=NULL WHERE id=?",
      state,
      provider || null,
      j.id,
    );
    if (!text)
      await run(
        e,
        "UPDATE orders SET mail=? WHERE shop=? AND id=? AND version=?",
        state,
        s.id,
        o.id,
        j.version,
      );
    await x
      .say(
        "#" +
          o.id +
          (provider
            ? " · 邮件服务已受理。"
            : " · 邮件结果待核实，请先查回执，勿重复发送。"),
      )
      .catch(() => {});
  }
}
export async function inbound(e, req, raw) {
  check(e.RESEND_WEBHOOK_SECRET && mailOn(e), "未启用", 404);
  const headers = {};
  for (const k of ["id", "timestamp", "signature"])
    headers["webhook-" + k] = req.headers.get("svix-" + k);
  let event;
  try {
    event = new Webhook(e.RESEND_WEBHOOK_SECRET).verify(raw, headers);
  } catch {
    check(false, "签名无效", 401);
  }
  const data = event.data;
  if (event.type === "email.received" && e.REPLY_DOMAIN) {
    const address = data.to?.find((v) => v.endsWith("@" + e.REPLY_DOMAIN));
    if (!address) return;
    const o = await one(
      e,
      "SELECT * FROM orders WHERE reply=?",
      address.split("@")[0],
    );
    const from = (data.from.match(/<([^>]+)>/)?.[1] || data.from).toLowerCase();
    if (!o?.email || o.email !== from) return;
    const s = await one(e, "SELECT * FROM shops WHERE id=?", o.shop);
    const mail = await resend(
      e,
      "emails/receiving/" + encodeURIComponent(data.email_id),
    );
    const x = await context(e, s, "", s.owner);
    if (
      !(await run(
        e,
        "INSERT OR IGNORE INTO events(shop,event,state) VALUES(?,?,'mail')",
        s.id,
        "mail:" + data.email_id,
      ))
    )
      return;
    await deliver(
      x,
      s.owner,
      `#${o.id} · 客户邮件（发件人未独立核实）\n${mail.text?.slice(0, 2800) || "无纯文本内容"}${data.attachments?.length ? "\n附件请在 Resend 后台核查。" : ""}`,
      [],
      o,
      null,
      "email",
    );
    return;
  }
  const state = {
    "email.delivered": "delivered",
    "email.bounced": "bounced",
    "email.complained": "complained",
    "email.failed": "failed",
  }[event.type];
  if (!state) return;
  const j = await one(
    e,
    "UPDATE mailjobs SET state=? WHERE provider=? AND state NOT IN ('complained','bounced') RETURNING *",
    state,
    data.email_id,
  );
  if (!j || j.id !== j.ticket + "-" + j.version) return;
  await run(
    e,
    "UPDATE orders SET mail=? WHERE shop=? AND id=? AND version=?",
    state,
    j.shop,
    j.ticket,
    j.version,
  );
  if (state === "bounced" || state === "complained") {
    const o = await one(
      e,
      "SELECT email FROM orders WHERE shop=? AND id=?",
      j.shop,
      j.ticket,
    );
    await run(
      e,
      "INSERT OR IGNORE INTO blocked_email VALUES(?)",
      await hash(o.email),
    );
    await run(
      e,
      "UPDATE chats SET email=NULL WHERE shop=? AND email=?",
      j.shop,
      o.email,
    );
  }
}
