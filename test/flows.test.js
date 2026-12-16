import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import { unzipSync } from "fflate";
import { drain } from "../src/email.js";
import { normalize } from "../public/words.js";
import app from "../src/index.js";
import { Webhook } from "standardwebhooks";
import { money, open, seal } from "../src/core.js";

const origin = "https://example.test";
const sample = {
  store: "小满",
  payee: "小满花店",
  name: "花束 <b>",
  description: "<script>alert(1)</script>",
  category: "physical",
  delivery: "到店",
  policy: "提前一天联系",
  currency: "CNY",
  price: "90",
  pricing: "fixed",
  unit: "束",
  mode: "review",
};
function setup(originURL = origin) {
  const db = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations").sort())
    db.exec(readFileSync("migrations/" + file, "utf8"));
  const DB = {
    prepare: (q) => ({
      bind: (...args) => {
        const stmt = db.prepare(q);
        return {
          first: () => stmt.get(...args) || null,
          all: () => ({ results: stmt.all(...args) }),
          run: () => ({ meta: stmt.run(...args) }),
        };
      },
    }),
  };
  let webhook,
    seq = 0,
    session = "",
    bot = 12345678,
    existing = false;
  const out = [],
    mails = [];
  const env = {
    DB,
    MASTER_KEY: "k".repeat(45),
    transport: async (url, opts) => {
      if (url.includes("/file/bot"))
        return new Response(new Uint8Array([1, 2, 3]));
      if (url.includes("emails/receiving"))
        return Response.json({ text: "回信测试" });
      const data = JSON.parse(opts.body || "{}");
      if (url.includes("resend.com")) {
        mails.push(data);
        return Response.json({ id: String(mails.length) });
      }
      const action = url.split("/").at(-1);
      let result = true;
      if (action === "getMe")
        result = {
          is_bot: true,
          id: bot,
          username: "flowers_bot",
          first_name: "Flowers",
        };
      if (action === "getWebhookInfo")
        result = { url: existing ? "https://another.example/" : "" };
      if (action === "setWebhook") webhook = data;
      if (action === "getFile")
        result = { file_path: "photos/1.jpg", file_size: 3 };
      if (action.startsWith("send")) {
        result = { message_id: ++seq };
        out.push({ ...data, ...result });
      }
      return Response.json({ ok: true, result });
    },
  };
  async function request(path, body, key = session, extra = {}) {
    const tasks = [];
    const r = await app.fetch(
      new Request(originURL + path, {
        method: body ? "POST" : "GET",
        body: body && JSON.stringify(body),
        headers: {
          Origin: originURL,
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
          ...extra,
        },
      }),
      env,
      { waitUntil: (t) => tasks.push(t) },
    );
    await Promise.all(tasks);
    return r;
  }
  async function api(op, body = {}) {
    const r = await request("/api/" + op, body);
    const data = await r.json();
    assert.equal(r.status, 200, JSON.stringify(data));
    return data;
  }
  const last = (person) =>
    out.filter((v) => v.chat_id === String(person)).at(-1);
  const button = (person, prefix) => {
    const b = last(person)
      ?.reply_markup?.inline_keyboard?.flat()
      .find((b) => b.text.startsWith(prefix));
    assert.ok(b, JSON.stringify([prefix, last(person)]));
    return b.callback_data;
  };
  async function tg(person, content, duplicate) {
    const base = {
      message_id: ++seq,
      chat: { type: "private", id: person },
      from: { id: person },
    };
    const u = { update_id: duplicate || seq };
    if (content.cb)
      u.callback_query = {
        id: "cb",
        message: base,
        from: base.from,
        data: content.cb,
      };
    else
      u.message = {
        ...base,
        ...(typeof content === "string" ? { text: content } : content),
      };
    const r = await request(new URL(webhook.url).pathname, u, "", {
      "x-telegram-bot-api-secret-token": webhook.secret_token,
    });
    assert.equal(r.status, 200);
    assert.equal(
      db
        .prepare("SELECT state FROM events WHERE event=?")
        .get(String(u.update_id)).state,
      "done",
      JSON.stringify(content),
    );
  }
  const press = (p, label) => tg(p, { cb: button(p, label) });
  const token = "12345678:" + "z".repeat(35);
  async function init() {
    const d = await api("connect", { token });
    session = d.key;
    assert.ok(!JSON.stringify(d).includes(token));
    assert.ok(
      !db.prepare("SELECT secret FROM shops").get().secret.includes(token),
    );
    await tg(222, "/start");
    assert.equal((await api("status")).bound, false);
    await tg(111, "/start " + d.link.split("=")[1]);
    await api("confirm", { code: (await api("status")).code });
    await press(111, "已收到");
    assert.equal((await api("status")).ready, true);
  }
  async function order(p) {
    await tg(222, "/start p_" + p.id + "_" + p.revision);
    await press(222, "选择数量");
    await tg(222, "2");
    await press(222, "确认提交");
  }
  return {
    init,
    env,
    db,
    tg,
    press,
    button,
    out,
    last,
    api,
    request,
    order,
    mails,
    token,
    hook: () => webhook,
    other: () => {
      bot++;
      session = "";
    },
    occupied: () => (existing = true),
  };
}
test("金额与加密上下文隔离", async () => {
  assert.equal(money("0.01"), 1);
  for (const v of ["0", "-20", "12.345", "1e8"]) assert.equal(money(v), null);
  const { env } = setup();
  await assert.rejects(open(env, "other", await seal(env, "store", "private")));
});
test("拒绝占用已有回调，验证来源、Webhook 密钥和管理会话", async () => {
  const x = setup();
  await x.init();
  assert.equal(
    (await x.request(new URL(x.hook().url).pathname, { update_id: 123 }))
      .status,
    401,
  );
  assert.equal((await x.request("/api/list", {}, "wrong")).status, 401);
  assert.equal(
    (await x.request("/api/list", {}, "", { origin: "https://wrong.example" }))
      .status,
    403,
  );
  await x.tg(111, "/manage");
  const code = x.last(111).reply_markup.inline_keyboard[0][0].url.split("=")[1];
  assert.equal((await x.request("/api/list", {}, code)).status, 401);
  assert.ok((await x.api("login", { code })).key);
  assert.equal((await x.request("/api/login", { code })).status, 401);
  x.occupied();
  assert.equal(
    (await x.request("/api/connect", { token: x.token })).status,
    409,
  );
});
test("店铺隔离、草稿与发布版本、商品页转义和 ZIP 安全", async () => {
  const x = setup();
  await x.init();
  const draft = await x.api("save", { product: sample });
  assert.equal((await x.request("/p/" + draft.id)).status, 404);
  const p = await x.api("publish", { ...draft, product: sample });
  assert.equal(
    (await x.request("/api/publish", { ...draft, product: sample })).status,
    400,
  );
  const html = await (await x.request("/p/" + p.id)).text();
  assert.ok(!html.includes("<script>"));
  const files = unzipSync(
    new Uint8Array(await (await x.request("/api/export", p)).arrayBuffer()),
  );
  assert.ok(!Buffer.from(files["index.html"]).toString().includes(x.token));
  assert.ok(html.includes("p_" + p.id + "_1"));
  x.other();
  await x.init();
  for (const op of ["get", "hide", "export"])
    assert.ok((await x.request("/api/" + op, p)).status >= 400);
  assert.equal((await x.api("list")).items.length, 0);
});
test("客服确认、过期报价、付款预览、重复核款、交付与聊天映射", async () => {
  const x = setup();
  await x.init();
  const { press, tg, button, last } = x;
  const p = await x.api("publish", { product: sample });
  await tg(222, "/start p_" + p.id + "_1");
  await press(222, "提交需求");
  await tg(222, "2");
  await tg(222, "周六取货");
  const submit = button(222, "确认提交");
  await tg(222, { cb: submit });
  await tg(222, { cb: submit });
  assert.equal((await x.api("list")).orders.length, 1);
  const ref = last(111).message_id;
  await tg(111, {
    reply_to_message: { message_id: ref },
    text: "下午三点吗？",
  });
  assert.match(last(222).text, /下午三点/);
  await press(111, "发报价");
  await tg(111, "170 下午自取");
  const stale = button(222, "接受报价");
  await press(111, "发报价");
  await tg(111, "180 下午自取");
  await tg(222, { cb: stale });
  assert.match(last(222).text, /旧操作/);
  await press(222, "接受报价");
  await press(111, "上传收款码");
  await tg(111, { photo: [{ file_id: "qr" }], caption: "微信" });
  const send = button(111, "确认发送");
  await tg(333, { cb: send });
  assert.match(last(333).text, /找不到/);
  await Promise.all([tg(111, { cb: send }), tg(111, { cb: send })]);
  assert.equal(x.out.filter((o) => o.photo && o.chat_id === "222").length, 0);
  await press(222, "核对收款方");
  assert.match(last(222).caption, /小满花店/);
  assert.equal(x.out.filter((o) => o.photo && o.chat_id === "222").length, 1);
  await press(222, "我已付款");
  const get = async () => (await x.api("list")).orders[0];
  assert.equal((await get()).status, "待核款");
  const before = (await x.api("list")).orders[0];
  const v = x.db.prepare("SELECT version FROM orders").get().version;
  const pay = button(111, "已到账");
  await tg(111, { cb: "credit:" + before.id + ":" + v });
  assert.equal((await get()).status, "待核款");
  await tg(111, { cb: pay });
  const credit = button(111, "确认收到");
  await tg(222, { cb: credit });
  assert.equal((await get()).status, "待核款");
  await tg(111, { cb: credit }, 34567);
  await tg(111, { cb: credit }, 34567);
  assert.equal((await get()).amount, 18000);
  assert.equal((await get()).status, "待交付");
  await press(111, "完成交付");
  assert.equal((await get()).status, "已完成");
});
test("直接下单、自动提醒、不扣库存、暂停与下架", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.tg(111, "/start");
  await x.press(111, "花束");
  await x.tg(111, { photo: [{ file_id: "code" }], caption: "微信" });
  await x.press(111, "确认启用");
  await x.order(p);
  await x.order(p);
  assert.deepEqual(
    (await x.api("list")).orders.map((o) => o.status),
    ["待付款", "待付款"],
  );
  await x.api("pause", { paused: true });
  await x.tg(222, "/start p_" + p.id + "_1");
  assert.match(x.last(222).text, /暂停/);
  await x.api("hide", p);
  assert.equal((await x.request("/p/" + p.id)).status, 404);
});
test("邮箱验证、无附件提醒、签名回信、送达回执", async () => {
  const x = setup();
  Object.assign(x.env, {
    RESEND_API_KEY: "mock",
    MAIL_FROM: "shop@example.test",
    REPLY_DOMAIN: "rx.example.test",
    RESEND_WEBHOOK_SECRET:
      "whsec_" + Buffer.from("mock-secret").toString("base64"),
  });
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.order(p);
  await x.press(222, "也发到邮箱");
  await x.tg(222, "a@example.test");
  await x.tg(222, x.mails[0].text.match(/\d{6}/)[0]);
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "qr" }], caption: "微信" });
  await x.press(111, "确认发送");
  assert.equal(x.mails[1].attachments, undefined);
  assert.doesNotMatch(x.mails[1].text, /https?:|小满|微信|<script>/);
  assert.match(x.mails[1].text, /\/orders/);
  const post = async (body) => {
    const date = new Date(),
      sig = new Webhook(x.env.RESEND_WEBHOOK_SECRET).sign(
        "msg",
        date,
        JSON.stringify(body),
      );
    const r = await x.request("/mailhook", body, "", {
      "svix-id": "msg",
      "svix-timestamp": String(Math.floor(+date / 1000)),
      "svix-signature": sig,
    });
    assert.equal(r.status, 200);
  };
  await post({ type: "email.delivered", data: { email_id: "2" } });
  assert.equal((await x.api("list")).orders[0].mail, "delivered");
  await post({
    type: "email.received",
    data: {
      email_id: "msg",
      from: "a@example.test",
      to: [x.mails[1].reply_to],
    },
  });
  assert.match(x.last(111).text, /回信测试/);
});

test("未完成绑定时重新开通会撤销旧会话和旧链接", async () => {
  const x = setup();
  const a = await x.api("connect", { token: x.token });
  const b = await x.api("connect", { token: x.token });
  assert.notEqual(a.link, b.link);
  assert.equal((await x.request("/api/status", {}, a.key)).status, 401);
  await x.tg(111, "/start " + a.link.split("=")[1]);
  assert.match(x.last(111).text, /失效/);
  await x.tg(111, "/start " + b.link.split("=")[1]);
  assert.match(x.last(111).text, /核对码/);
});
test("翻页仅显示本人订单，店铺可以查看全部", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  for (let i = 0; i < 11; i++) await x.order(p);
  await x.tg(222, "/orders");
  await x.press(222, "下一页");
  assert.equal(x.last(222).reply_markup.inline_keyboard.length, 2);
  await x.tg(333, "/orders");
  assert.equal(x.last(333).text, "暂无订单");
  await x.tg(111, "/orders");
  await x.press(111, "下一页");
  assert.match(x.last(111).text, /选择订单/);
});
test("数字商品和起步价不能直接发码", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", {
    product: { ...sample, category: "digital", mode: "direct" },
  });
  await x.tg(222, "/start p_" + p.id + "_1");
  assert.equal(x.last(222).reply_markup.inline_keyboard.length, 1);
  await x.press(222, "联系店铺");
  await x.tg(222, "想了解价格");
  await x.press(222, "确认提交");
  assert.equal((await x.api("list")).orders[0].status, "咨询");
  const q = await x.api("publish", {
    product: { ...sample, pricing: "from", mode: "direct" },
  });
  await x.tg(222, "/start p_" + q.id + "_1");
  assert.ok(x.button(222, "提交需求"));
});
test("更换收款码后旧操作失效，收款人不符会暂停订单，不能继续查码", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.order(p);
  assert.equal(
    (await x.request("/api/disconnect", { username: "flowers_bot" })).status,
    400,
  );
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "original" }], caption: "微信" });
  await x.press(111, "确认发送");
  const old = x.button(222, "核对收款方");
  await x.press(111, "更换收款码");
  await x.tg(111, { photo: [{ file_id: "replacement" }], caption: "支付宝" });
  await x.press(111, "确认发送");
  await x.tg(222, { cb: old });
  assert.match(x.last(222).text, /旧操作失效/);
  assert.equal(x.last(222).photo, undefined);
  const current = x.button(222, "核对收款方");
  await x.tg(333, { cb: current });
  assert.equal(x.last(333).photo, undefined);
  await x.tg(222, { cb: current });
  assert.equal(x.last(222).photo, "replacement");
  await x.press(222, "收款信息不符");
  assert.match(x.last(222).text, /请勿付款/);
  assert.equal(x.db.prepare("SELECT qr FROM orders").get().qr, null);
  await x.tg(222, { cb: current });
  assert.equal(x.last(222).photo, undefined);
  assert.equal((await x.api("list")).orders[0].status, "付款暂停");
  await x.press(111, "核查后关闭");
  x.db.exec("UPDATE orders SET qr='legacy'");
  await x.press(111, "确认已解决");
  assert.equal(x.db.prepare("SELECT qr FROM orders").get().qr, null);
  assert.equal((await x.api("list")).orders[0].status, "已取消");
});
test("解除托管清除在线凭证、会话和在售页，恢复连接不变更接单人", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: sample });
  const old = x.hook();
  assert.equal(
    (await x.request("/api/disconnect", { username: "other" })).status,
    400,
  );
  await x.api("disconnect", { username: "flowers_bot" });
  assert.equal((await x.request("/api/status", {})).status, 401);
  assert.equal((await x.request("/p/" + p.id)).status, 404);
  assert.equal(x.db.prepare("SELECT secret FROM shops").get().secret, "");
  assert.equal(
    (
      await x.request(new URL(old.url).pathname, { update_id: 42 }, "", {
        "x-telegram-bot-api-secret-token": old.secret_token,
      })
    ).status,
    401,
  );
  assert.deepEqual(await x.api("connect", { token: x.token }), {
    reconnected: true,
  });
  await x.tg(111, "/manage");
  assert.match(x.last(111).text, /管理链接/);
  assert.equal(x.db.prepare("SELECT paused FROM shops").get().paused, 1);
});
test("六语商品页保留商家原文并展示收款人，无收款名不能发布实物", async () => {
  const x = setup();
  await x.init();
  assert.equal(
    (await x.request("/api/publish", { product: { ...sample, payee: "" } }))
      .status,
    400,
  );
  const p = await x.api("publish", {
    product: { ...sample, payee: "Kit & Co" },
  });
  for (const lang of ["zh", "en", "th", "es", "fr", "de"]) {
    const r = await x.request("/p/" + p.id + "?lang=" + lang);
    const html = await r.text();
    assert.ok(
      html.includes('lang="' + lang + '"') &&
        html.includes("Kit &amp; Co") &&
        html.includes("#buyer") &&
        html.includes(sample.store),
    );
    if (lang !== "zh")
      assert.doesNotMatch(html, /商家声明收款方|售后说明|交付及费用/);
  }
});
test("英语商品页下单后，商家仍用中文接单，买家可核对、查码和报告异常", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.tg(222, "/start p_" + p.id + "_1_en");
  await x.press(222, "Choose quantity");
  await x.tg(222, "2");
  await x.press(222, "Confirm");
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "test" }], caption: "Wallet" });
  await x.press(111, "确认发送");
  assert.match(x.last(222).text, /No QR by email/);
  await x.press(222, "Check payee");
  assert.match(x.last(222).caption, /小满花店/);
  await x.press(222, "Mismatch");
  assert.match(x.last(222).text, /Do not pay/);
  assert.match(x.last(111).text, /买家报告/);
});
test("付款误报后可暂停，商家无法接收时买家仍看到停止付款警告", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.tg(222, "/start p_" + p.id + "_1_en");
  await x.press(222, "Choose quantity");
  await x.tg(222, "1");
  await x.press(222, "Confirm");
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "code" }], caption: "Wallet" });
  await x.press(111, "确认发送");
  await x.press(222, "I have paid");
  const send = x.env.transport;
  x.env.transport = (url, opts) =>
    JSON.parse(opts.body).chat_id === "111"
      ? Response.json({ ok: false, error_code: 403 })
      : send(url, opts);
  await x.press(222, "Mistake");
  assert.match(x.last(222).text, /Do not pay/);
  assert.match(x.last(222).text, /Seller unreachable/);
  assert.doesNotMatch(x.last(222).text, /核款|请勿/);
  assert.equal(
    x.db.prepare("SELECT status FROM orders").get().status,
    "付款暂停",
  );
});
test("只删除同一服务的回调，Token 已撤销时也可解除本地托管", async () => {
  for (const kind of ["alias", "other", "revoked"]) {
    const x = setup("https://bots.idoris.ai");
    await x.init();
    const send = x.env.transport;
    let deleted = false;
    x.env.transport = (url, opts) => {
      if (url.endsWith("/getWebhookInfo")) {
        const recorded = x
          .hook()
          .url.replace(
            "bots.idoris.ai",
            kind === "alias"
              ? "saleportgram.jhfnetboy.workers.dev"
              : "example.org",
          );
        return Response.json(
          kind === "revoked"
            ? { ok: false, error_code: 401 }
            : { ok: true, result: { url: recorded } },
        );
      }
      if (url.endsWith("/deleteWebhook")) deleted = true;
      return send(url, opts);
    };
    await x.api("disconnect", { username: "flowers_bot" });
    assert.equal(deleted, kind === "alias");
    assert.equal((await x.request("/api/status", {})).status, 401);
  }
});
test("恢复连接时串行登记同一 Bot 回调，旧接单人仍能取得管理链接", async () => {
  const x = setup();
  await x.init();
  await x.api("disconnect", { username: "flowers_bot" });
  const send = x.env.transport;
  let calls = 0;
  x.env.transport = async (url, opts) => {
    if (url.endsWith("/setWebhook")) {
      calls++;
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    return send(url, opts);
  };
  const r = await Promise.all(
    [1, 2].map(() => x.request("/api/connect", { token: x.token })),
  );
  assert.equal(calls, 1);
  assert.deepEqual(r.map((v) => v.status).sort(), [200, 429]);
  await x.tg(111, "/manage");
  assert.match(x.last(111).text, /管理链接/);
});
test("旧任务、过期版本和非待付款订单都不发信，旧快照缺失收款人不能继续查码", async () => {
  assert.equal(normalize(["en"]), "zh");
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.order(p);
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "code" }], caption: "Wallet" });
  await x.press(111, "确认发送");
  const cb = x.button(222, "核对收款方");
  x.db.exec(
    "UPDATE orders SET snapshot=json_remove(snapshot,'$.payee'),email='sample@example.test'",
  );
  await x.tg(222, { cb });
  assert.equal(x.last(222).photo, undefined);
  Object.assign(x.env, {
    RESEND_API_KEY: "mock",
    MAIL_FROM: "shop@example.test",
  });
  const o = x.db.prepare("SELECT * FROM orders").get();
  for (const id of ["legacy", "version", "status"]) {
    if (id === "status") x.db.exec("UPDATE orders SET status='付款暂停'");
    x.db
      .prepare(
        "INSERT INTO mailjobs(id,shop,ticket,version,payload) VALUES(?,?,?,?,?)",
      )
      .run(
        id,
        o.shop,
        o.id,
        id === "version" ? o.version - 1 : o.version,
        await seal(
          x.env,
          id,
          JSON.stringify(
            id === "legacy" ? { text: "old" } : { reminder: true },
          ),
        ),
      );
    await drain(x.env);
    assert.equal(
      x.db.prepare("SELECT state FROM mailjobs WHERE id=?").get(id).state,
      "obsolete",
    );
  }
  assert.equal(x.mails.length, 0);
});
test("待核款误暂停后，旧确认被撤销，商家可重新核款后交付，无需二次付款", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.order(p);
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "wallet" }], caption: "Wallet" });
  await x.press(111, "确认发送");
  await x.press(222, "我已付款");
  const state = () =>
    x.db.prepare("SELECT status,qr,confirmation FROM orders").get();
  assert.equal(state().status, "待核款");
  await x.press(111, "已到账");
  const stale = x.button(111, "确认收到");
  await x.press(222, "误报");
  assert.equal(state().status, "付款暂停");
  assert.equal(state().qr, null);
  assert.equal(state().confirmation, null);
  await x.tg(111, { cb: stale });
  assert.equal(state().status, "付款暂停");
  await x.press(111, "已到账");
  const current = x.button(111, "确认收到");
  assert.notEqual(current, stale);
  await x.tg(222, { cb: current });
  assert.equal(state().status, "付款暂停");
  await x.tg(111, { cb: current });
  assert.equal(state().status, "待交付");
  assert.equal(state().qr, null);
  await x.press(111, "完成交付");
  assert.equal(state().status, "已完成");
  assert.equal(x.out.filter((v) => v.chat_id === "222" && v.photo).length, 0);
});
test("注册新 webhook 期间不能用旧绑定码抢先认领，注册后仍能接收消息", async () => {
  const x = setup();
  const first = await x.api("connect", { token: x.token });
  await x.tg(111, "/start " + first.link.split("=")[1]);
  const { code } = await (await x.request("/api/status", {}, first.key)).json();
  assert.ok(code);
  const send = x.env.transport;
  let confirm;
  x.env.transport = async (url, opts) => {
    const response = await send(url, opts);
    if (url.endsWith("/setWebhook"))
      confirm = await x.request("/api/confirm", { code }, first.key);
    return response;
  };
  const next = await x.api("connect", { token: x.token });
  assert.equal(confirm.status, 429);
  assert.equal(x.db.prepare("SELECT owner FROM shops").get().owner, null);
  await x.tg(111, "/start " + next.link.split("=")[1]);
  const fresh = await (await x.request("/api/status", {}, next.key)).json();
  assert.ok(fresh.code);
  assert.equal(
    (await x.request("/api/confirm", { code: fresh.code }, next.key)).status,
    200,
  );
  await x.press(111, "已收到");
  assert.equal(x.db.prepare("SELECT ready FROM shops").get().ready, 1);
});
test("旧快照无收款方时商家可暂停核查并关闭，不允许换码", async () => {
  const x = setup();
  await x.init();
  const p = await x.api("publish", { product: { ...sample, mode: "direct" } });
  await x.order(p);
  await x.press(111, "上传收款码");
  await x.tg(111, { photo: [{ file_id: "wallet" }], caption: "Wallet" });
  await x.press(111, "确认发送");
  const old = x.button(111, "更换收款码");
  x.db.exec("UPDATE orders SET snapshot=json_remove(snapshot,'$.payee')");
  await x.tg(111, { cb: old });
  assert.doesNotMatch(JSON.stringify(x.last(111)), /undefined|更换收款码/);
  await x.press(111, "缺少收款方");
  assert.equal((await x.api("list")).orders[0].status, "付款暂停");
  await x.press(111, "核查后关闭");
  await x.press(111, "确认已解决");
  assert.equal((await x.api("list")).orders[0].status, "已取消");
});
