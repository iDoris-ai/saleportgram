// Run only against local Wrangler D1. No Telegram or email API calls.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { uid, hash } from "../src/core.js";
const origin = "http://localhost:18941";
const db = (sql) =>
  execFileSync(
    "node_modules/.bin/wrangler",
    ["d1", "execute", "DB", "--local", "--command", sql],
    { stdio: "pipe" },
  );
const shop = uid(20),
  session = uid();
const browser = await chromium.launch();
try {
  db(`INSERT INTO shops(id,bot,username,name,secret,hook,owner,ready) VALUES ('${shop}','${shop}','example_flowers_bot','小满花店','local','local','123',1);
INSERT INTO sessions VALUES ('${await hash(session)}','${shop}','link',unixepoch()+180);`);
  const page = await browser.newPage({
    viewport: { width: 1250, height: 810 },
    deviceScaleFactor: 2,
  });
  page.setDefaultTimeout(7000);
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(origin + "/saleportgram");
  const cover = await page.locator(".poster").screenshot();
  await page.goto("about:blank");
  await page.goto(origin + "/saleportgram#login=" + session);
  await page.locator("#desk").waitFor();
  for (const [key, value] of Object.entries({
    name: "夏日橙光 · 鲜花束",
    unit: "束",
    payee: "小满花店",
    description: "橙色非洲菊搭配季节绿叶。含手写卡片与礼品包装，可自选祝福语。",
    price: "128",
    question: "希望哪天自取？",
    delivery: "周二至周日 10:00 至 18:00 门店自取。",
    policy: "提前一天联系店铺，可免费修改取花时间。",
  })) {
    await page.fill("[name=" + key + "]", value);
  }
  await page.setInputFiles("#file", {
    name: "flower.png",
    mimeType: "image/png",
    buffer: cover,
  });
  await page.locator("#sample img").waitFor();
  await page.click("#publish");
  await page.locator("#published").waitFor();
  const link = await page.locator("#view").getAttribute("href");
  const item = await browser.newPage({
    viewport: { width: 1190, height: 740 },
  });
  await item.goto(origin + link);
  assert.match(
    await item.locator("a.cta").getAttribute("href"),
    /^https:\/\/t.me\/example_flowers_bot\?start=p_[a-f0-9]{16}_1$/,
  );
  assert.equal(await item.locator("strong").innerText(), "CNY 128.00 / 束");
  if (process.env.DOC_SHOTS)
    await item.screenshot({ path: "docs/images/product.png", fullPage: true });
  await page.fill("[name=price]", "155");
  await page.click("#save");
  await page.getByText("草稿已保存", { exact: true }).first().waitFor();
  await item.reload();
  assert.equal(await item.locator("strong").innerText(), "CNY 128.00 / 束");
  await page.click("#publish");
  await page.getByText("已发布 · v2", { exact: true }).waitFor();
  await item.reload();
  assert.equal(await item.locator("strong").innerText(), "CNY 155.00 / 束");
  page.on("dialog", (dialog) => dialog.accept());
  await page.click("#hide");
  await page.locator("#published").waitFor({ state: "hidden" });
  assert.equal((await item.reload()).status(), 404);
  console.log(
    "local D1 login, publish, draft isolation, pricing, unpublish passed",
  );
} finally {
  await browser.close();
  db(
    `DELETE FROM products WHERE shop='${shop}'; DELETE FROM shops WHERE id='${shop}';`,
  );
}
