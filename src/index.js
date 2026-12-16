import {
  check,
  hash,
  json,
  one,
  all,
  run,
  seal,
  open,
  bounded,
  Problem,
} from "./core.js";
import { admin } from "./admin.js";
import { handle } from "./bot.js";
import { inbound, drain } from "./email.js";
import { page } from "./page.js";

async function processEvent(e, s, id, origin) {
  const task = await one(
    e,
    "UPDATE events SET state='running' WHERE shop=? AND event=? AND state='pending' RETURNING payload",
    s.id,
    id,
  );
  if (!task) return;
  try {
    await handle(
      e,
      s,
      origin,
      JSON.parse(await open(e, s.id + id, task.payload)),
    );
    await run(
      e,
      "UPDATE events SET state='done',payload=NULL WHERE shop=? AND event=?",
      s.id,
      id,
    );
  } catch (err) {
    // A Telegram request may already have reached the recipient. Never blindly replay it.
    await run(
      e,
      "UPDATE events SET state='inspect' WHERE shop=? AND event=?",
      s.id,
      id,
    );
    console.error("event_failed", s.id, id, err.name);
  }
}
async function parse(req) {
  const bytes = await bounded(req.body, 550000);
  try {
    return JSON.parse(bytes.toString());
  } catch {
    check(false, "请求格式无效");
  }
}
async function route(req, e, ctx) {
  const { pathname: path, origin } = new URL(req.url);
  const method = req.method;
  if (path === "/healthz")
    return json({
      revision: e.BUILD_SHA,
      ok: !!(await one(e, "SELECT count(*) n FROM shops")) && !!e.MASTER_KEY,
    });
  if (method === "GET" && /^\/p\/[a-f0-9]{16}$/.test(path))
    return page(
      e,
      path.slice(3),
      null,
      new URL(req.url).searchParams.get("lang"),
    );
  if (method === "POST" && path === "/mailhook") {
    await inbound(e, req, (await bounded(req.body, 250000)).toString());
    return json({ ok: true });
  }
  if (method === "POST" && /^\/hooks\/[a-f0-9]{20}$/.test(path)) {
    const s = await one(e, "SELECT * FROM shops WHERE id=?", path.slice(7));
    check(
      s &&
        s.hook ===
          (await hash(
            req.headers.get("x-telegram-bot-api-secret-token") || "",
          )),
      "无效密钥",
      401,
    );
    const u = await parse(req);
    check(Number.isSafeInteger(u?.update_id));
    const id = String(u.update_id);
    const data = await seal(e, s.id + id, JSON.stringify(u));
    if (
      await run(
        e,
        "INSERT OR IGNORE INTO events(shop,event,payload,state,origin) VALUES(?,?,?,'pending',?)",
        s.id,
        id,
        data,
        origin,
      )
    ) {
      await processEvent(e, s, id, origin);
      ctx.waitUntil(drain(e, s.id));
    }
    return json({ ok: true });
  }
  if (path.startsWith("/api/")) {
    check(
      method === "POST" &&
        req.headers.get("content-type")?.startsWith("application/json") &&
        req.headers.get("origin") === origin,
      "需要同源请求",
      403,
    );
    const action = path.slice(5);
    const b = await parse(req);
    check(b && typeof b === "object");
    return admin(
      e,
      action,
      req.headers.get("Authorization")?.replace(/^Bearer /, "") || "",
      b,
      origin,
      req.headers.get("cf-connecting-ip") || "local",
    );
  }
  check(method === "GET" || method === "HEAD", "找不到页面", 404);
  const asset = new URL(req.url);
  if (path === "/" && asset.hostname === "bots.idoris.ai")
    asset.pathname = "/directory";
  if (path === "/saleportgram" || path === "/saleportgram/")
    asset.pathname = "/";
  const r = await e.ASSETS.fetch(new Request(asset, req));
  const response = new Response(r.body, r);
  response.headers.set(
    "Content-Security-Policy",
    "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; img-src 'self' data: blob:; form-action 'self'; style-src 'self' 'unsafe-inline'",
  );
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Content-Type-Options", "nosniff");
  return response;
}
export default {
  async fetch(req, e, ctx) {
    try {
      return await route(req, e, ctx);
    } catch (error) {
      if (error instanceof Problem)
        return json({ error: error.message }, error.status);
      console.error("request_failed", error.name);
      return json({ error: "服务暂不可用，请稍后重试" }, 500);
    }
  },
  async scheduled(event, e) {
    await drain(e);
    for (const task of await all(
      e,
      "SELECT shop,event,origin FROM events WHERE state='pending' AND created<unixepoch()-60 LIMIT 3",
    )) {
      const s = await one(e, "SELECT * FROM shops WHERE id=?", task.shop);
      if (s)
        await processEvent(e, s, task.event, task.origin || e.PUBLIC_ORIGIN);
    }
    await run(
      e,
      "UPDATE events SET state='inspect' WHERE state='running' AND created<unixepoch()-300",
    );
    await run(e, "DELETE FROM events WHERE created<unixepoch()-604800");
    await run(e, "DELETE FROM limits WHERE expires<unixepoch()");
    await run(e, "DELETE FROM sessions WHERE expires<unixepoch()");
  },
};
