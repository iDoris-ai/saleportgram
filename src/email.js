import { translate } from "../public/words.js";
import { Webhook } from "standardwebhooks";
import {
  one,
  run,
  all,
  uid,
  hash,
  now,
  mailOn,
  check,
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
          subject: "Saleportgram · " + x.t("邮箱验证"),
          text: code + " · " + x.t("验证码有效期 10 分钟，非本人申请请忽略。"),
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
export async function sendMail(x, o) {
  const id = o.id + "-" + o.version;
  const payload = await seal(x.e, id, JSON.stringify({ reminder: true }));
  await run(
    x.e,
    "INSERT OR IGNORE INTO mailjobs(id,shop,ticket,version,payload) VALUES(?,?,?,?,?)",
    id,
    x.s.id,
    o.id,
    o.version,
    payload,
  );
  await run(
    x.e,
    "UPDATE orders SET mail='queued' WHERE shop=? AND id=?",
    x.s.id,
    o.id,
  );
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
      !s?.secret ||
      text ||
      !o?.email ||
      o.status !== "待付款" ||
      j.version !== o.version
    ) {
      await run(
        e,
        "UPDATE mailjobs SET state='obsolete',payload=NULL WHERE id=?",
        j.id,
      );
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

    const x = await context(e, s, "", s.owner);
    let provider = null;
    try {
      // Only signed-in chat can display payment details. Never interpolate seller-controlled content.
      const body = {
        from: e.MAIL_FROM,
        to: [o.email],
        subject: "Saleportgram · #" + o.id,
        text:
          "#" +
          o.id +
          " · " +
          translate(
            JSON.parse(o.snapshot).lang,
            "自行打开下单时的 Telegram 对话，输入 /orders。邮件不提供收款码、支付链接或收款账户。请勿按邮件付款。",
          ),
      };
      if (e.REPLY_DOMAIN && e.RESEND_WEBHOOK_SECRET)
        body.reply_to = o.reply + "@" + e.REPLY_DOMAIN;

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
    if (!s?.secret) return;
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
