import { translate } from "../public/words.js";
import {
  one,
  all,
  run,
  uid,
  hash,
  now,
  amount,
  price,
  mailOn,
} from "./core.js";
import { sendMail } from "./email.js";
export const btn = (text, callback_data) => ({ text, callback_data });
export const getOrder = (x, id) =>
  one(x.e, "SELECT * FROM orders WHERE shop=? AND id=?", x.s.id, id);
const product = (x, id) =>
  one(
    x.e,
    "SELECT id,live,revision,auto,qr,method FROM products WHERE shop=? AND id=?",
    x.s.id,
    id,
  );
export const state = (x, v) =>
  run(
    x.e,
    "INSERT INTO chats(shop,person,state) VALUES(?,?,?) ON CONFLICT(shop,person) DO UPDATE SET state=excluded.state",
    x.s.id,
    x.me,
    v ? JSON.stringify(v) : null,
  );
export const active = (o) =>
  !["已取消", "已完成", "咨询结束"].includes(o.status);
export const tag = (o) => "#" + o.id;
export const key = (o, op) => `${op}:${o.id}:${o.version}`;
const header = (o, lang) =>
  `${tag(o)} · ${translate(lang, o.status)}\n${JSON.parse(o.snapshot).name} × ${o.quantity} · ${translate(lang, amount(JSON.parse(o.snapshot), o.amount))}`;
export const cash = (o) =>
  JSON.parse(o.snapshot).category !== "digital" && o.amount > 0;
const canCredit = (o) =>
  cash(o) &&
  (["待付款", "待核款"].includes(o.status) ||
    (o.status === "付款暂停" && o.sent === 1));
const needsPayee = (o) =>
  cash(o) &&
  !JSON.parse(o.snapshot).payee &&
  ["待付款", "待发送确认", "待发付款通知", "待核款"].includes(o.status);
export const askMail = (x, o) =>
  mailOn(x.e) &&
  !o.email &&
  ["待客服确认", "待客户确认", "待发付款通知"].includes(o.status);
export function controls(x, o, owner) {
  const a = (t, op) =>
    btn(owner ? t : translate(JSON.parse(o.snapshot).lang, t), key(o, op));
  const rows = [];
  if (active(o)) rows.push([a(owner ? "回复客户" : "联系店铺", "say")]);
  if (owner) {
    if (["待客服确认", "待客户确认"].includes(o.status))
      rows.push([a("发报价", "quote")]);
    if (o.status === "付款暂停") rows.push([a("核查后关闭此单", "resolve")]);
    if (needsPayee(o)) rows.push([a("缺少收款方，暂停核查", "hold")]);
    else if (o.status === "待发付款通知") rows.push([a("上传收款码", "qr")]);
    if (!needsPayee(o) && o.status === "待发送确认")
      rows.push([a("预览收款码", "preview"), a("换码", "qr")]);
    if (canCredit(o)) rows.push([a("已到账", "paid")]);
    if (!needsPayee(o) && o.status === "待付款")
      rows.push([a("更换收款码", "qr")]);
    if (o.status === "待交付") rows.push([a("完成交付", "finish")]);
    if (o.status === "咨询") rows.push([a("结束咨询", "close")]);
    if (o.mail === "failed" && o.status === "待付款")
      rows.push([a("仅重发邮件", "resend")]);
  } else {
    if (o.status === "待客户确认")
      rows.push([a("接受报价", "accept"), a("继续商量", "revise")]);
    if (o.status === "待付款" && o.qr && JSON.parse(o.snapshot).payee)
      rows.push([a("核对收款方并查看码", "verifyqr")]);
    if (o.status === "待核款")
      rows.push([a("误报或信息不符，暂停付款", "mismatch")]);
    if (o.status === "待付款" || (o.sent && o.status === "待发送确认"))
      rows.push([a("收款信息不符，暂停付款", "mismatch")]);
    if (o.status === "待付款" || (o.sent && o.status === "待发送确认"))
      rows.push([a("我已付款", "reported")]);
    if (askMail(x, o)) rows.push([a("也发到邮箱", "email")]);
  }
  if (
    !o.sent &&
    ["待客服确认", "待客户确认", "待发付款通知", "待发送确认"].includes(
      o.status,
    )
  )
    rows.push([a(owner ? "拒单" : "取消订单", "cancel")]);
  return rows;
}
export async function deliver(
  x,
  to,
  text,
  buttons = [],
  o = null,
  photo = null,
  channel = "tg",
) {
  const opts = {
    chat_id: to,
    ...(photo
      ? { photo, caption: text.slice(0, 1024) }
      : { text: text.slice(0, 4096) }),
  };
  if (buttons.length) opts.reply_markup = { inline_keyboard: buttons };
  const sent = await x.tg(photo ? "sendPhoto" : "sendMessage", opts);
  if (o)
    await run(
      x.e,
      "INSERT OR REPLACE INTO messages VALUES(?,?,?,?,?)",
      x.s.id,
      to,
      sent.message_id,
      o.id,
      channel,
    );
  return sent;
}
export async function card(x, o, to, note = "", photo = null) {
  const owner = to === x.s.owner;
  const lang = owner ? "zh" : JSON.parse(o.snapshot).lang;
  const text = [
    header(o, lang),
    !owner && o.status === "待付款" ? paymentWarning(o) : null,
    !owner && o.status === "付款暂停"
      ? translate(
          lang,
          "请勿付款。请通过原有可信联系方式确认，已扣款请立即联系支付机构。",
        )
      : null,
    translate(lang, note),
    photo ? null : o.detail,
    photo ? null : o.quote,
    owner && o.mail ? "邮件 · " + o.mail : null,
  ]
    .filter(Boolean)
    .join("\n");
  return deliver(x, to, text, controls(x, o, owner), o, photo);
}
export async function both(x, o, note = "", sellerNote = "") {
  let failed = false;
  try {
    await card(x, o, x.s.owner, sellerNote);
  } catch {
    failed = true;
  }
  const lang = JSON.parse(o.snapshot).lang;
  await card(
    x,
    o,
    o.person,
    failed
      ? [
          translate(lang, note),
          translate(lang, "暂未联系到店铺，请稍后查询订单"),
        ]
          .filter(Boolean)
          .join("\n")
      : note,
  );
}
export async function change(x, o, status, fields = {}) {
  const next = await one(
    x.e,
    `UPDATE orders SET status=?, confirmation=NULL,confirm_until=NULL, version=version+1 ${Object.keys(
      fields,
    )
      .map((k) => "," + k + "=?")
      .join("")} WHERE id=? AND shop=? AND version=? RETURNING *`,
    status,
    ...Object.values(fields),
    o.id,
    x.s.id,
    o.version,
  );
  if (!next) {
    await x.say("订单有更新，请用 /orders 查看最新状态。");
    return;
  }
  await run(
    x.e,
    "INSERT OR IGNORE INTO actions(shop,ticket,version,action,actor) VALUES(?,?,?,?,?)",
    x.s.id,
    o.id,
    next.version,
    status,
    x.me,
  );
  return next;
}
export async function catalog(x) {
  if (x.s.paused && !x.owner)
    return x.say("店铺暂停接单，已有订单可发送 /orders 查看。");
  const list = await all(
    x.e,
    `SELECT id,revision,json_extract(live,'$.name') name FROM products WHERE shop=? AND live IS NOT NULL ORDER BY updated DESC`,
    x.s.id,
  );
  const rows = list.map((i) => [
    btn(i.name.slice(0, 48), `${x.owner ? "auto" : "p"}_${i.id}_${i.revision}`),
  ]);
  return x.say(
    x.owner
      ? "接单工作台\n/orders 查看订单\n/manage 管理商品\n选择固定价商品可配置自动提醒。"
      : list.length
        ? "欢迎，选择商品了解详情。"
        : "店铺筹备中，请稍后再来。",
    rows,
  );
}
export async function show(x, action, id, rev) {
  const item = await product(x, id);
  if (!item?.live || x.s.paused)
    return x.say("商品已下架或暂停接单，发送 /start 查看店铺。");
  const p = JSON.parse(item.live);
  const ref = item.id + "_" + item.revision;
  if (x.owner) {
    if (p.mode !== "direct" || p.category === "digital")
      return x.say("只有直接下单的实物或线下服务支持自动提醒。");
    await state(x, { op: "auto", id, rev: item.revision });
    return x.say(
      `${p.name} · ${price(p)}\n发送可重复使用的收款码照片，说明填写支付方式。只能使用由买家填写金额的通用码。发 /cancel 退出。`,
      item.auto ? [[btn("关闭自动提醒", "off_" + ref)]] : [],
    );
  }
  if (rev != item.revision || action === "p") {
    const rows =
      p.category === "digital"
        ? []
        : [
            [
              btn(
                x.t(p.mode === "direct" ? "选择数量" : "提交需求"),
                "buy_" + ref,
              ),
            ],
          ];
    rows.push([btn(x.t("联系店铺"), "q_" + ref)]);
    return x.say(
      [
        rev != item.revision ? x.t("商品已更新，请确认最新条件。") : "",
        p.store,
        p.payee ? x.t("商家声明收款方") + " · " + p.payee : null,
        p.name,
        p.pricing === "ask"
          ? x.t("联系报价")
          : amount(p) +
            (p.pricing === "from" ? " " + x.t("起") : "") +
            " / " +
            p.unit,
        p.description,
        p.delivery,
        p.policy,
        p.contact,
      ]
        .filter(Boolean)
        .join("\n"),
      rows,
    );
  }
  if (action === "q" || p.category === "digital") {
    await state(x, { op: "inquiry", id, rev });
    return x.say("请写下咨询内容，店铺会通过 Bot 回复。");
  }
  await state(x, { op: "qty", id, rev });
  return x.say("请输入数量（1 至 999），或发送 /cancel 退出。");
}
export async function prepare(x, st, t) {
  const item = await product(x, st.id);
  if (!item?.live || item.revision != st.rev || x.s.paused) {
    await state(x, null);
    return show(x, "p", st.id, st.rev);
  }
  const p = JSON.parse(item.live);
  if (st.op === "qty") {
    if (!/^[1-9]\d{0,2}$/.test(t)) return x.say("数量应为 1 至 999 的整数。");
    st.qty = Number(t);
    if (p.question || p.mode === "review") {
      await state(x, { ...st, op: "detail" });
      return deliver(
        x,
        x.me,
        p.question || x.t("请填写需求、交付日期或其他备注。"),
      );
    }
  } else st.detail = t;
  const token = uid(16);
  await state(x, { ...st, op: "confirm", token, inquiry: st.op === "inquiry" });
  return x.say(
    [
      p.name,
      st.op === "inquiry"
        ? x.t("提交咨询")
        : `${x.t("数量")} ${st.qty} · ${p.mode === "review" ? x.t("客服确认后再付款") : amount(p, p.price * st.qty)}`,
      st.detail,
      p.delivery,
    ]
      .filter(Boolean)
      .join("\n"),
    [[btn(x.t("确认提交"), "submit:" + token), btn(x.t("取消"), "back")]],
  );
}
export async function submit(x, st, token) {
  if (x.owner || st?.op !== "confirm" || st.token !== token)
    return x.say("本次提交已失效，发送 /orders 查看订单。");
  const item = await product(x, st.id);
  if (!item?.live || item.revision != st.rev || x.s.paused) {
    await state(x, null);
    return show(x, "p", st.id, st.rev);
  }
  const p = JSON.parse(item.live);
  p.lang = x.lang;
  delete p.image;
  const direct = !st.inquiry && p.mode === "direct" && p.category !== "digital";
  const id = (await hash(x.s.id + x.me + token)).slice(0, 12);
  const chat = await one(
    x.e,
    "SELECT email FROM chats WHERE shop=? AND person=?",
    x.s.id,
    x.me,
  );
  const created = await run(
    x.e,
    `INSERT OR IGNORE INTO orders(id,shop,person,product,revision,snapshot,quantity,detail,amount,status,reply,email)
SELECT ?,?,?,?,?,?,?,?,?,?,?,? FROM products p JOIN shops s ON p.shop=s.id WHERE p.id=? AND p.shop=? AND p.revision=? AND p.live IS NOT NULL AND s.paused=0`,
    id,
    x.s.id,
    x.me,
    item.id,
    item.revision,
    JSON.stringify(p),
    st.qty || 1,
    st.detail || "",
    direct ? p.price * st.qty : null,
    st.inquiry ? "咨询" : direct ? "待发付款通知" : "待客服确认",
    uid(),
    chat?.email || null,
    item.id,
    x.s.id,
    item.revision,
  );
  if (!created)
    return x.say("已处理或商品已更新，请重新查看 /orders 或 /start。");
  await state(x, null);
  const o = await getOrder(x, id);
  if (direct && item.auto && item.qr && p.payee)
    return payNotice(x, o, item.qr, item.method);
  return both(
    x,
    o,
    direct ? "请等待付款通知。" : "已登记，暂不用付款。",
    "新订单 · 直接回复此消息即可联系客户",
  );
}
function paymentWarning(o) {
  const p = JSON.parse(o.snapshot);
  if (!p.payee) return translate(p.lang, "付款资料不完整，请勿付款。");
  return (
    translate(p.lang, "商家声明收款方") +
    " · " +
    p.payee +
    "\n" +
    translate(
      p.lang,
      "支付前请在付款应用核对收款方、币种与金额。如有不同请停止。平台不认证商家，不提供担保。邮件不会提供收款码。",
    )
  );
}
async function payNotice(x, o, qr, method) {
  if (!["待发付款通知", "待发送确认"].includes(o.status))
    return x.say("此操作已失效。");
  if (!cash(o) || !qr || !method || !JSON.parse(o.snapshot).payee)
    return x.say("付款资料不完整。");
  const next = await change(x, o, "待付款", { qr, method, sent: 1 });
  if (!next) return;
  const note = `${method} · ${tag(o)} · ${translate(JSON.parse(o.snapshot).lang, "已付请勿重复付款。")}`;
  let result = "Telegram 已提交";
  try {
    await card(x, next, o.person, note);
  } catch {
    result = "Telegram 发送结果未知，请与客户核对后再换码。";
  }
  if (next.email && mailOn(x.e)) {
    try {
      await sendMail(x, next);
      result += " · 邮件已排队";
    } catch {
      result += " · 邮件未提交";
    }
  }
  return card(x, next, x.s.owner, result);
}
export async function showOrders(x, page = 0) {
  const rows = await all(
    x.e,
    `SELECT * FROM orders WHERE shop=? ${x.owner ? "" : "AND person=?"} ORDER BY status IN ('已取消','已完成','咨询结束'), created DESC, id DESC LIMIT 11 OFFSET ?`,
    x.s.id,
    ...(x.owner ? [] : [x.me]),
    page * 10,
  );
  const buttons = rows
    .slice(0, 10)
    .map((o) => [
      btn(header(o, x.lang).replace("\n", " ").slice(0, 55), key(o, "view")),
    ]);
  const nav = [];
  if (page) nav.push(btn(x.t("上一页"), "orders:" + (page - 1)));
  if (rows.length > 10) nav.push(btn(x.t("下一页"), "orders:" + (page + 1)));
  if (nav.length) buttons.push(nav);
  return x.say(rows.length ? "选择订单查看详情" : "暂无订单", buttons);
}
export async function operator(x, o, op) {
  if (needsPayee(o)) {
    if (op === "hold") {
      const next = await change(x, o, "付款暂停", { qr: null });
      if (next)
        await both(x, next, "", "请核实旧单流水，已收款请核款并继续交付。");
      return;
    }
    if (["qr", "preview", "send", "resend"].includes(op))
      return card(x, o, x.me, "没有收款方记录，请暂停核查。");
  }
  if (op === "resolve" && o.status === "付款暂停") {
    return x.say(
      "先核对是否已扣款。已收款且要交付时，请返回订单点「已到账」。关闭会取消订单，不会退款，仅在双方已解决后关闭。",
      [[btn("确认已解决并关闭", key(o, "resolved"))]],
    );
  }
  if (op === "resolved" && o.status === "付款暂停") {
    const next = await change(x, o, "已取消", { qr: null });
    if (next) await both(x, next, "原订单已关闭，勿使用原收款码。");
    return;
  }
  if (op === "paid" && canCredit(o)) {
    const nonce = uid(12);
    if (
      !(await run(
        x.e,
        "UPDATE orders SET confirmation=?,confirm_until=? WHERE shop=? AND id=? AND version=?",
        nonce,
        now() + 300,
        x.s.id,
        o.id,
        o.version,
      ))
    )
      return x.say("订单已更新。");
    return x.say(
      header(o) +
        "\n请先查看商家实际收款流水，截图不能作为到账依据。" +
        (o.status === "付款暂停"
          ? "本单曾暂停，请先与买家核实款项归属，再确认交付。"
          : ""),
      [
        [
          btn(
            "确认收到 " + amount(JSON.parse(o.snapshot), o.amount),
            key(o, "credit-" + nonce),
          ),
        ],
      ],
    );
  }
  if (
    o.confirmation &&
    op === "credit-" + o.confirmation &&
    o.confirm_until > now() &&
    canCredit(o)
  ) {
    const next = await change(x, o, "待交付", { paid: now() });
    if (next) await both(x, next, "店铺已确认到账，请等待交付。", "已核款");
    return;
  }
  if (op === "finish" && o.status === "待交付") {
    const next = await change(x, o, "已完成", { finished: now() });
    if (next) await both(x, next, "订单已完成。");
    return;
  }
  if (op === "close" && o.status === "咨询") {
    const next = await change(x, o, "咨询结束");
    if (next) await both(x, next);
    return;
  }
  if (
    op === "resend" &&
    o.status === "待付款" &&
    o.mail === "failed" &&
    o.email
  ) {
    const next = await change(x, o, "待付款", { mail: null });
    if (next) {
      await sendMail(x, next);
      await x.say("已重新提交邮件任务。");
    }
    return;
  }
  if (op === "preview" && o.status === "待发送确认") return preview(x, o);
  if (op === "send" && o.status === "待发送确认")
    return payNotice(x, o, o.qr, o.method);
  if (op === "quote" && ["待客户确认", "待客服确认"].includes(o.status)) {
    await state(x, { op, id: o.id, v: o.version });
    return x.say(
      tag(o) +
        " · 请输入最终总价和交付说明，如「180 周六下午三点自取」。币种 " +
        JSON.parse(o.snapshot).currency,
    );
  }
  if (
    op === "qr" &&
    ["待发付款通知", "待发送确认", "待付款"].includes(o.status)
  ) {
    await state(x, { op, id: o.id, v: o.version });
    return x.say(
      tag(o) +
        " · 请发收款码图片，说明写支付方式，如「微信」。换码前请核对旧码是否到账。",
    );
  }
  return x.say("此操作已失效。");
}
export async function preview(x, o) {
  if (!JSON.parse(o.snapshot).payee)
    return card(x, o, x.me, "请暂停并核查旧单。");
  return deliver(
    x,
    x.me,
    header(o) +
      "\n" +
      JSON.parse(o.snapshot).payee +
      " · " +
      o.method +
      " · 核对实际收款方和金额\n客户在原 Bot 查码。邮件仅提醒。" +
      (o.email ? "提醒地址 " + o.email : ""),
    [[btn("确认发送", key(o, "send")), btn("换码", key(o, "qr"))]],
    o,
    o.qr,
  );
}
