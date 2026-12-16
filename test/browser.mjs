import { chromium } from "playwright";
import { unzipSync } from "fflate";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
const url = process.env.BASE_URL || "http://localhost:18941/saleportgram";
const dir = await fs.mkdtemp(path.join(os.tmpdir(), "saleportgram-"));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
page.setDefaultTimeout(7000);
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.status() + " " + r.url());
});
const snap = async (name, fullPage = false) =>
  page.screenshot({
    path:
      (process.env.DOC_SHOTS ? "docs/images/" : os.tmpdir() + "/") +
      name +
      ".png",
    fullPage,
  });
try {
  await page.goto(url);
  await page.locator("#launch").waitFor();
  await snap("connect");
  await page.click("#next");
  await page.click("#demo");
  await page.locator("#sample h2").waitFor();
  await snap("editor");
  await page.click("#publish");
  await page.getByText("模拟订单", { exact: true }).waitFor();
  await page.click(".close");
  await page.selectOption("[name=mode]", "direct");
  await page.click("#publish");
  await page.getByText("CNY 128.00 · 待发付款通知").waitFor();
  await page.click(".close");
  await page.selectOption("[name=pricing]", "ask");
  assert.equal(await page.locator("[name=mode]").inputValue(), "review");
  const cover = await page.locator("#sample").screenshot();
  await page.setInputFiles("#file", {
    name: "test.png",
    mimeType: "image/png",
    buffer: cover,
  });
  await page.locator("#sample img").waitFor();
  const download = page.waitForEvent("download");
  await page.click("#download");
  const files = unzipSync(await fs.readFile(await (await download).path()));
  assert.deepEqual(Object.keys(files).sort(), [
    "README.txt",
    "cover.jpg",
    "index.html",
    "style.css",
  ]);
  for (const [name, data] of Object.entries(files))
    await fs.writeFile(path.join(dir, name), data);
  await page.goto(pathToFileURL(path.join(dir, "index.html")).href);
  assert.ok(await page.locator("img").evaluate((img) => img.naturalWidth > 0));
  assert.equal(await page.locator("strong").innerText(), "联系报价");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await snap("mobile", true);
  for (const selector of ["#launch", "#sample"]) {
    if (selector === "#sample") await page.click("#demo");
    await page.locator(selector).waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  assert.deepEqual(errors, []);
  console.log("desktop, mobile, demo checkout and offline ZIP passed", url);
} finally {
  await browser.close();
  await fs.rm(dir, { recursive: true, force: true });
}
