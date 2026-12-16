import {
  run,
  one,
  all,
  uid,
  hash,
  check,
  seal,
  session,
  now,
  limit,
  telegram,
  open,
  validate,
  json,
  mailOn,
} from "./core.js";
import { page, render } from "./page.js";
const profile = (s) => ({
  name: s.name,
  username: s.username,
  ready: !!s.ready,
  paused: !!s.paused,
  code: s.candidate ? s.code : null,
  bound: !!s.owner,
});
const hosts = [
  "https://bots.idoris.ai",
  "https://saleportgram.jhfnetboy.workers.dev",
];
function ownWebhook(url, origin, id) {
  return (hosts.includes(origin) ? hosts : [origin]).some(
    (base) => url === base + "/hooks/" + id,
  );
}
// Serialize Telegram webhook changes for the same bot. Bound the lock lifetime
// to recover after an interrupted Worker invocation.
async function withBotLock(e, bot, fn) {
  const id = "webhook:" + bot;
  const nonce = crypto.getRandomValues(new Uint32Array(1))[0];
  check(
    await run(
      e,
      "INSERT INTO limits(id,count,expires) VALUES (?,?,unixepoch()+60) ON CONFLICT(id) DO UPDATE SET count=excluded.count,expires=excluded.expires WHERE limits.expires<unixepoch()",
      id,
      nonce,
    ),
    "请求过于频繁，请稍后再试",
    429,
  );
  try {
    return await fn();
  } finally {
    await run(e, "DELETE FROM limits WHERE id=? AND count=?", id, nonce);
  }
}
async function connect(e, token, origin, old) {
  check(
    /^\d{4,20}:[A-Za-z0-9_-]{25,80}$/.test(token),
    "请粘贴 BotFather 签发的完整 Token",
  );
  const call = (method, args) => telegram(e, token, method, args);
  const bot = await call("getMe");
  check(bot.is_bot && /^[A-Za-z0-9_]+$/.test(bot.username), "无法识别此 Bot");
  if (old) check(old.bot === String(bot.id), "只能更换同一个 Bot 的 Token");
  return withBotLock(e, bot.id, () =>
    register(e, token, origin, old, bot, call),
  );
}
async function register(e, token, origin, old, bot, call) {
  const prior = await one(
    e,
    "SELECT id,owner,secret FROM shops WHERE bot=?",
    String(bot.id),
  );
  if (old)
    check(
      prior?.id === old.id && prior.secret === old.secret,
      "请重新打开管理页",
      409,
    );
  // Only Telegram can validate a replacement token. Never transfer shop ownership.
  const reconnect =
    !old &&
    prior?.owner &&
    (!prior.secret || token !== (await open(e, prior.id, prior.secret)));
  const resume = !old && prior && (!prior.owner || reconnect);
  const id = old?.id || (resume && prior.id) || uid(20),
    callback = origin + "/hooks/" + id;
  const info = await call("getWebhookInfo");
  if (
    prior?.owner &&
    !old &&
    !reconnect &&
    (!info.url || ownWebhook(info.url, origin, prior.id))
  )
    check(false, "该 Bot 已绑定，请在 Telegram 私聊发送 /manage。", 409);
  check(
    !info.url || ownWebhook(info.url, origin, id),
    "此 Bot 已接入其他服务。请先在原服务解除托管。",
    409,
  );
  const secret = await seal(e, id, token),
    hook = uid();
  if (!old && !resume) {
    const saved = await run(
      e,
      "INSERT OR IGNORE INTO shops(id,bot,username,name,secret,hook) VALUES(?,?,?,?,?,?)",
      id,
      String(bot.id),
      bot.username,
      bot.first_name,
      secret,
      await hash(hook),
    );
    check(
      saved,
      "该 Bot 已登记。请在原页面继续，或在 Telegram 发送 /manage。",
      409,
    );
  }
  // Keep the reservation if Telegram times out after accepting the registration.
  await call("setWebhook", {
    url: callback,
    secret_token: hook,
    allowed_updates: ["message", "callback_query"],
    max_connections: 2,
  });
  if (old) {
    await run(
      e,
      "UPDATE shops SET username=?,secret=?,hook=? WHERE id=?",
      bot.username,
      secret,
      await hash(hook),
      id,
    );
    return json({ ok: true });
  }
  if (reconnect) {
    check(
      await run(
        e,
        "UPDATE shops SET username=?,secret=?,hook=?,ready=1 WHERE id=? AND secret=?",
        bot.username,
        secret,
        await hash(hook),
        id,
        prior.secret,
      ),
      "请重新打开管理页",
    );
    await run(e, "DELETE FROM sessions WHERE shop=?", id);
    return json({ reconnected: true });
  }
  if (resume) {
    check(
      await run(
        e,
        "UPDATE shops SET secret=?,hook=?,candidate=NULL,code=NULL,link=NULL WHERE id=? AND owner IS NULL",
        secret,
        await hash(hook),
        id,
      ),
      "绑定已完成，请发送 /manage",
    );
    await run(e, "DELETE FROM sessions WHERE shop=? AND kind='setup'", id);
  }
  const key = await session(e, id, "setup", 1800);
  return json({
    key,
    username: bot.username,
    link: await bindLink(e, id, bot.username),
  });
}
async function bindLink(e, id, name) {
  const nonce = uid();
  await run(
    e,
    "UPDATE shops SET link=?,expires=?,candidate=NULL,code=NULL WHERE id=? AND owner IS NULL",
    await hash(nonce),
    now() + 600,
    id,
  );
  return `https://t.me/${name}?start=b_${nonce}`;
}
export async function admin(e, action, key, b, origin, ip) {
  if (action === "connect") {
    await limit(e, "connect:" + ip, 12, 600);
    return connect(e, String(b.token || "").trim(), origin);
  }
  if (action === "demo") {
    await limit(e, "demo:" + ip, 30, 600);
    return render(
      {
        demo: true,
        id: "demo",
        revision: 1,
        live: JSON.stringify(validate(b.product, true)),
      },
      true,
      b.lang,
    );
  }
  const h = await hash(action === "login" ? String(b.code || "") : key);
  if (action === "login") {
    const login = await one(
      e,
      "DELETE FROM sessions WHERE hash=? AND kind='link' AND expires>unixepoch() RETURNING shop",
      h,
    );
    check(login, "管理链接已过期，请重新发送 /manage", 401);
    return json({ key: await session(e, login.shop) });
  }
  const s = await one(
    e,
    "SELECT s.*,a.kind FROM shops s JOIN sessions a ON s.id=a.shop WHERE a.hash=? AND a.kind IN ('setup','admin') AND a.expires>unixepoch()",
    h,
  );
  check(s, "会话过期，请从 Telegram 发送 /manage 重新进入", 401);
  if (action === "status") return json({ ...profile(s), mail: mailOn(e) });
  if (action === "disconnect")
    return withBotLock(e, s.bot, async () => {
      check(b.username === s.username, "请输入完整的 Bot 用户名");
      check(s.ready && s.owner, "请先完成绑定");
      const count = await one(
        e,
        "UPDATE shops SET paused=1 WHERE id=? AND secret=? AND NOT EXISTS(SELECT 1 FROM orders WHERE shop=shops.id AND status NOT IN ('已取消','已完成','咨询结束')) RETURNING id",
        s.id,
        s.secret,
      );
      check(count, "请先处理未完成的订单");
      const token = await open(e, s.id, s.secret);
      try {
        const { url } = await telegram(e, token, "getWebhookInfo");
        if (ownWebhook(url, origin, s.id))
          await telegram(e, token, "deleteWebhook", {
            drop_pending_updates: false,
          });
      } catch (error) {
        if (error.status !== 410) throw error;
      }
      // Keep order history but remove active credentials and revoke all browser sessions.
      await run(
        e,
        "UPDATE shops SET secret='',hook='',paused=1,ready=0,link=NULL,code=NULL WHERE id=?",
        s.id,
      );
      await run(e, "DELETE FROM sessions WHERE shop=?", s.id);
      await run(
        e,
        "UPDATE products SET auto=0,qr=NULL,live=NULL,revision=revision+1 WHERE shop=?",
        s.id,
      );
      return json({ ok: true });
    });
  if (action === "logout") {
    await run(e, "DELETE FROM sessions WHERE hash=?", h);
    return json({ ok: true });
  }
  if (action === "bind" && !s.owner)
    return json({ link: await bindLink(e, s.id, s.username) });
  if (action === "confirm" && !s.ready)
    return withBotLock(e, s.bot, async () => {
      if (!s.owner) {
        check(
          s.candidate && s.code === b.code && s.expires > now(),
          "核对码已过期，请重新绑定",
        );
        check(
          await run(
            e,
            "UPDATE shops SET owner=candidate,code=NULL,link=NULL WHERE id=? AND candidate=? AND code=? AND owner IS NULL AND secret=?",
            s.id,
            s.candidate,
            s.code,
            s.secret,
          ),
          "请刷新状态",
        );
      }
      await telegram(e, await open(e, s.id, s.secret), "sendMessage", {
        chat_id: s.owner || s.candidate,
        text: "Saleportgram · 试收订单\n这是一条测试消息，不会实际收款。确认后回到网页发布首件商品。",
        reply_markup: {
          inline_keyboard: [
            [{ text: "已收到，完成绑定", callback_data: "ready" }],
          ],
        },
      });
      return json({ ok: true });
    });
  check(s.ready, "请先完成绑定", 403);
  if (s.kind === "setup")
    await run(
      e,
      "UPDATE sessions SET kind='admin',expires=? WHERE hash=?",
      now() + 86400,
      h,
    );
  if (action === "rotate")
    return connect(e, String(b.token || "").trim(), origin, s);
  if (action === "pause")
    await withBotLock(e, s.bot, async () =>
      check(
        await run(
          e,
          "UPDATE shops SET paused=? WHERE id=? AND secret=?",
          b.paused ? 1 : 0,
          s.id,
          s.secret,
        ),
        "请重新打开管理页",
        409,
      ),
    );
  else if (action === "export") return page(e, b.id, s.id, b.lang);
  else if (action === "list") {
    const items = await all(
      e,
      `SELECT id,revision,json_extract(draft,'$.name') name,live IS NOT NULL published,auto FROM products WHERE shop=? ORDER BY updated DESC`,
      s.id,
    );
    const orders = await all(
      e,
      `SELECT id,json_extract(snapshot,'$.name') name,quantity,status,amount,json_extract(snapshot,'$.currency') currency,created,mail FROM orders WHERE shop=? ORDER BY created DESC LIMIT 100`,
      s.id,
    );
    return json({ items, orders });
  } else if (action === "get") {
    const item = await one(
      e,
      "SELECT draft,revision,live IS NOT NULL published,auto FROM products WHERE shop=? AND id=?",
      s.id,
      b.id,
    );
    check(item, "商品不存在", 404);
    return json({ ...item, draft: JSON.parse(item.draft) });
  } else if (action === "hide") {
    check(
      await run(
        e,
        "UPDATE products SET live=NULL,auto=0,revision=revision+1 WHERE id=? AND shop=? AND revision=?",
        b.id,
        s.id,
        b.revision,
      ),
      "商品版本已变化，请重新载入",
    );
  } else if (action === "save" || action === "publish") {
    const draft = JSON.stringify(validate(b.product, false));
    const live =
      action === "publish" ? JSON.stringify(validate(b.product, true)) : null;
    const id = b.id || uid(16);
    if (!b.id) {
      check(
        await run(
          e,
          "INSERT INTO products(id,shop,draft,live,revision) SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM products WHERE shop=?)<100",
          id,
          s.id,
          draft,
          live,
          live ? 1 : 0,
          s.id,
        ),
        "每店最多 100 件商品",
      );
    } else {
      const update = live ? "live=?,revision=revision+1,auto=0," : "";
      check(
        await run(
          e,
          `UPDATE products SET ${update} draft=?,updated=unixepoch() WHERE id=? AND shop=? AND revision=?`,
          ...(live ? [live] : []),
          draft,
          id,
          s.id,
          b.revision,
        ),
        "商品版本已变化，请重新载入",
      );
    }
    return json({ id, revision: (b.revision || 0) + (live ? 1 : 0) });
  } else check(action === "pause", "不存在的操作", 404);
  return json({ ok: true });
}
