import { normalize, translate } from "../public/words.js";
import {
  btn,
  key,
  askMail,
  tag,
  getOrder,
  state,
  active,
  cash,
  controls,
  deliver,
  card,
  both,
  change,
  catalog,
  show,
  prepare,
  submit,
  showOrders,
  operator,
  preview,
} from "./lifecycle.js";
import {
  run,
  one,
  all,
  uid,
  hash,
  session,
  now,
  money,
  open,
  telegram,
} from "./core.js";
import { verifyEmail } from "./email.js";
async function callback(x, data, st) {
  if (data === "ready" && x.owner) {
    await run(
      x.e,
      "UPDATE shops SET ready=1 WHERE id=? AND owner=? AND secret=? AND ready=0",
      x.s.id,
      x.me,
      x.s.secret,
    );
    return x.say("绑定完成，请回到开通页填写商品。以后可发送 /manage。");
  }
  if (!x.s.ready) return;
  if (/^orders:[0-9]{1,6}$/.test(data))
    return showOrders(x, Number(data.slice(7)));
  if (data === "back") {
    await state(x, null);
    return catalog(x);
  }
  if (/^(buy|p|q|auto)_/.test(data)) return show(x, ...data.split("_"));
  if (x.owner && /^(enable|off)_/.test(data)) {
    const [action, id, rev, nonce] = data.split("_");
    if (
      action === "enable" &&
      (st?.op !== "enable" ||
        st.id !== id ||
        nonce !== st.nonce ||
        st.rev != rev)
    )
      return x.say("预览已失效。");
    const ok = await run(
      x.e,
      `UPDATE products SET auto=?,qr=?,method=? WHERE shop=? AND id=? AND revision=? AND live IS NOT NULL AND json_extract(live,'$.mode')='direct' AND json_extract(live,'$.category')!='digital'`,
      action === "enable" ? 1 : 0,
      action === "enable" ? st.photo : null,
      action === "enable" ? st.method : null,
      x.s.id,
      id,
      rev,
    );
    await state(x, null);
    return x.say(
      ok
        ? action === "enable"
          ? "已启用自动提醒。"
          : "已停用自动提醒。"
        : "商品已变化，请重新设置。",
    );
  }
  const [op, id, v] = data.split(":");
  if (op === "submit") return submit(x, st, id);
  const o = await getOrder(x, id || "");
  if (!o || (!x.owner && x.me !== o.person)) return x.say("找不到此订单。");
  if (op === "view" || o.version != v)
    return card(
      x,
      o,
      x.me,
      op === "view" ? "" : "订单状态已更新，旧操作失效。",
    );
  if (!active(o)) return x.say("订单已结束。");
  if (op === "say") {
    await state(x, { op, id });
    return x.say(tag(o) + " · " + x.t("请输入要转达的消息。"));
  }
  if (
    op === "cancel" &&
    !o.sent &&
    ["待客户确认", "待客服确认", "待发付款通知", "待发送确认"].includes(
      o.status,
    )
  ) {
    const next = await change(x, o, "已取消");
    if (next) await both(x, next);
    return;
  }
  if (x.owner) return operator(x, o, op);
  if (
    op === "verifyqr" &&
    o.status === "待付款" &&
    cash(o) &&
    o.qr &&
    JSON.parse(o.snapshot).payee
  ) {
    return card(
      x,
      o,
      x.me,
      o.method +
        " · " +
        translate(
          JSON.parse(o.snapshot).lang,
          "只用本次查到的码。已付款切勿重付。",
        ),
      o.qr,
    );
  }
  if (
    op === "mismatch" &&
    (o.status === "待核款" ||
      o.status === "待付款" ||
      (o.sent && o.status === "待发送确认"))
  ) {
    const next = await change(x, o, "付款暂停", { qr: null });
    if (next)
      await both(
        x,
        next,
        "",
        "买家报告付款异常。已停止本单发码，请核查流水与收款设置。",
      );
    return;
  }
  if (op === "email" && askMail(x, o)) {
    await state(x, { op, id, v });
    return x.say(
      "请输入你自己的邮箱。验证后用于本店本单及后续订单的付款通知，输入 /forget 可清除后续授权。",
    );
  }
  if (o.status === "待客户确认" && ["accept", "revise"].includes(op)) {
    const next = await change(
      x,
      o,
      op === "accept" ? "待发付款通知" : "待客服确认",
      op === "accept" ? {} : { quote: null, amount: null },
    );
    if (next) await both(x, next);
    return;
  }
  if (
    op === "reported" &&
    (o.status === "待付款" || (o.sent && o.status === "待发送确认"))
  ) {
    const next = await change(x, o, "待核款");
    if (next)
      await both(
        x,
        next,
        "等待商家核对，请勿重复付款。可回复本消息附截图。",
        "客户称已付款，请核对流水。",
      );
    return;
  }
  return x.say("无效操作。");
}
async function message(x, st, m, t) {
  const photo = m.photo?.at(-1)?.file_id;
  const caption = m.caption?.trim() || "";
  const ref = m.reply_to_message?.message_id;
  const target =
    ref &&
    (await one(
      x.e,
      "SELECT * FROM messages WHERE shop=? AND person=? AND message=?",
      x.s.id,
      x.me,
      ref,
    ));
  if (ref && !target) return x.say("无法关联原消息，请从 /orders 选择订单。");
  if (!ref && x.owner && st?.op === "enable")
    return x.say("请先确认自动提醒预览，或发送 /cancel。");
  if (!ref && x.owner && st?.op === "auto") {
    if (!photo || !caption || caption.length > 30)
      return x.say("请发收款码图片并在说明中填写支付方式。");
    const nonce = uid(12);
    await state(x, { ...st, op: "enable", nonce, photo, method: caption });
    return deliver(
      x,
      x.me,
      "仅使用可重复收款且未锁定金额的通用码。\n" +
        caption +
        " · 请核对试发图片。",
      [[btn("确认启用", "enable_" + st.id + "_" + st.rev + "_" + nonce)]],
      null,
      photo,
    );
  }
  if (!ref && !x.owner && ["qty", "detail", "inquiry"].includes(st?.op) && t)
    return prepare(x, st, t);
  let o = await getOrder(x, target?.ticket || st?.id || "");
  if (!o && !x.owner && !ref && !st) {
    const rows = await all(
      x.e,
      "SELECT * FROM orders WHERE shop=? AND person=? AND status NOT IN ('已取消','已完成','咨询结束') LIMIT 2",
      x.s.id,
      x.me,
    );
    if (rows.length === 1) o = rows[0];
  }
  if (!o || (!x.owner && o.person !== x.me) || !active(o))
    return x.say("请先从 /start 选商品，或用 /orders 选择需要回复的订单。");
  if (ref && !x.owner && ["email", "verify"].includes(st?.op))
    return x.say("请输入邮箱或验证码，不要引用消息。发送 /cancel 可退出。");
  if (!ref && st?.v != null && st.v != o.version)
    return card(x, o, x.me, "订单已更新，请重新操作。");
  if (!ref && !x.owner && ["email", "verify"].includes(st?.op)) {
    try {
      return await verifyEmail(x, st, t, o, state, card);
    } catch (error) {
      if (error.status === 429) return x.say(error.message);
      throw error;
    }
  }
  if (x.owner && photo) {
    if (st?.op !== "qr" || st.id !== o.id || st.v !== o.version)
      return x.say("图片未发送。请从 /orders 选择订单，点击上传或更换收款码。");
    if (
      !cash(o) ||
      !["待发付款通知", "待发送确认", "待付款"].includes(o.status)
    )
      return x.say("客户确认价格后才能发码。");
    if (!caption || caption.length > 30 || /\s\d/.test(caption))
      return x.say("收款码说明只填支付方式，不含金额。");
    const next = await change(x, o, "待发送确认", {
      qr: photo,
      method: caption,
    });
    if (next) {
      await state(x, null);
      await preview(x, next);
    }
    return;
  }
  if (!ref && x.owner && st?.op === "quote") {
    const [raw, ...rest] = t.split(/\s+/);
    if (!money(raw) || !rest.length || t.length > 300)
      return x.say("请填写金额和交付说明，如「180 周六自取」。");
    const next = await change(x, o, "待客户确认", {
      amount: money(raw),
      quote: rest.join(" "),
    });
    if (next) {
      await state(x, null);
      await both(x, next, "请检查总价与交付条件。");
    }
    return;
  }
  if (!ref && x.owner && st?.op === "qr") return x.say("请发收款码照片。");
  if (!t && !photo) return x.say("请使用文字或照片。");
  await deliver(
    x,
    x.owner ? o.person : x.s.owner,
    tag(o) +
      (x.owner
        ? " · " + translate(JSON.parse(o.snapshot).lang, "店铺回复") + "\n"
        : " · 客户留言\n") +
      (t || caption || "客户图片"),
    controls(x, o, !x.owner),
    o,
    photo,
  );
  if (!ref) await state(x, null);
  return card(x, o, x.me, "消息已转达。");
}
export async function context(e, s, origin, me) {
  const token = await open(e, s.id, s.secret);
  const tg = (method, args) => telegram(e, token, method, args);
  const x = { e, s, origin, me, owner: s.owner === me, tg, token };
  x.t = (value) => translate(x.lang, value);
  x.say = (text, ...args) => deliver(x, me, x.t(text), ...args);
  return x;
}
export async function handle(e, s, origin, u) {
  const cb = u.callback_query,
    m = cb?.message || u.message;
  const from = cb?.from || m?.from;
  if (
    !from ||
    from.is_bot ||
    m?.chat?.type !== "private" ||
    m.chat.id !== from.id
  )
    return;
  const me = String(from.id),
    x = await context(e, s, origin, me);
  if (cb)
    await x
      .tg("answerCallbackQuery", { callback_query_id: cb.id })
      .catch(() => {});
  const t = (m.text || "").trim().slice(0, 600);
  if (!cb && t.startsWith("/start b_") && !s.owner) {
    const code = String(
      (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000,
    );
    const saved = await run(
      e,
      "UPDATE shops SET candidate=?,code=?,link=NULL WHERE id=? AND link=? AND expires>unixepoch() AND owner IS NULL",
      me,
      code,
      s.id,
      await hash(t.slice(9)),
    );
    return x.say(
      saved
        ? "核对码 " + code + "，请在原网页核对并确认绑定。"
        : "链接失效，请回到开通页重新生成。",
    );
  }
  if (!cb && x.owner && t === "/manage") {
    const link = await session(e, s.id, "link", 300);
    return x.say("管理链接仅限本人使用，五分钟内有效。", [
      [{ text: "管理店铺", url: origin + "/saleportgram#login=" + link }],
    ]);
  }
  if (!s.ready && !(x.owner && cb?.data === "ready"))
    return x.say("店铺筹备中。");
  const row = await one(
    e,
    "SELECT state,lang FROM chats WHERE shop=? AND person=?",
    s.id,
    me,
  );
  const st = JSON.parse(row?.state || "null");
  const match =
    !cb &&
    /^\/start ([pq])_([a-f0-9]{16})_(\d+)(?:_(en|th|es|de|fr))?$/.exec(t);
  if (!x.owner) {
    x.lang = normalize(
      match ? match[4] : row?.lang || from.language_code?.split("-")[0],
    );
    if (match)
      await run(
        e,
        "INSERT INTO chats(shop,person,lang) VALUES(?,?,?) ON CONFLICT(shop,person) DO UPDATE SET lang=excluded.lang",
        s.id,
        me,
        x.lang,
      );
  }
  if (cb) {
    return callback(x, cb.data || "", st);
  }
  if (t === "/orders") {
    await state(x, null);
    return showOrders(x);
  }
  if (t === "/forget") {
    await run(
      e,
      "UPDATE chats SET email=NULL,state=NULL WHERE shop=? AND person=?",
      s.id,
      me,
    );
    return x.say("已解除后续订单的邮箱授权。");
  }
  if (t.startsWith("/start") || t === "/cancel" || t === "/help") {
    await state(x, null);

    return match ? show(x, ...match.slice(1)) : catalog(x);
  }
  return message(x, st, m, t);
}
