import { chromium } from "playwright";
import assert from "node:assert/strict";
import { languages } from "../public/words.js";
const browser = await chromium.launch();
const origin = process.env.HUB_URL || "http://localhost:18941";
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
page.setDefaultTimeout(8500);
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
async function inspect(lang, step) {
  const results = await page.evaluate(() => {
    const strings = document.body.innerText
      .replaceAll("中文", "")
      .split("\n")
      .filter((text) => /\p{Script=Han}/u.test(text));
    return [document.documentElement.scrollWidth, strings];
  });
  if (results[0] > 375) errors.push([lang, step, "width", results[0]]);
  if (lang !== "zh" && results[1].length) errors.push([lang, step, results[1]]);
}
try {
  await page.goto(origin + "/");
  await page.waitForSelector("#lang option", { state: "attached" });
  assert.equal(await page.inputValue("#lang"), "zh");
  assert.equal(await page.locator(".cards article").count(), 4);
  assert.equal(await page.locator(".cards article:has(a)").count(), 1);
  for (const lang of Object.keys(languages)) {
    if (lang !== "zh") {
      await page.selectOption("#lang", lang);
      await page.waitForURL("**/?lang=" + lang);
    }
    await page.waitForSelector('html[lang="' + lang + '"]');
    await inspect(lang, "hub");
    if (lang === "zh" && process.env.DOC_SHOTS) {
      await page.setViewportSize({ width: 1440, height: 920 });
      await page.screenshot({ path: "docs/images/bots.png", fullPage: true });
      await page.setViewportSize({ width: 375, height: 812 });
    }
    await page.click(".live .action");
    await page.waitForSelector('html[lang="' + lang + '"] #launch');
    await inspect(lang, "app");
    for (let i = 0; i < 2; i++) {
      await page.click("#next");
      await inspect(lang, "slide");
    }
    await page.click("#demo");
    await page.waitForSelector("#sample h2");
    await inspect(lang, "editor");
    await page.click("#publish");
    await page.waitForSelector("dialog[open]");
    await inspect(lang, "order");
    await page.click("#mismatch");
    await page.waitForSelector("dialog a[href*=buyer]");
    await inspect(lang, "mismatch");
    await page.goto(origin + "/trust?lang=" + lang + "#buyer");
    await page.waitForSelector('html[lang="' + lang + '"] #buyer');
    await inspect(lang, "trust");
    await page.goto(origin + "/");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Directory, checkout demo and trust page passed in all six languages",
    origin,
  );
} finally {
  await browser.close();
}
