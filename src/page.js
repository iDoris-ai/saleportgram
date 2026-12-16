import { zipSync, strToU8 } from "fflate";
import { languages, normalize, translate } from "../public/words.js";
import { amount, check, one } from "./core.js";
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const css = `*{box-sizing:border-box}body{margin:0;background:#f5f5ef;color:#18271e;font:16px/1.7 system-ui,sans-serif;overflow-wrap:anywhere}main{max-width:1030px;margin:auto;padding:5vw 24px}header{border-bottom:1px solid #cfd5cb;padding-bottom:18px;display:flex;align-items:center;gap:12px;font-weight:700}header i{width:17px;height:17px;border-radius:50%;background:#15634c}article{display:grid;grid-template-columns:1fr 1fr;gap:5vw;padding:42px 0}img{width:100%;border-radius:20px;max-height:70vh;object-fit:contain;background:#e6eae3}.basic{display:block;max-width:680px;margin:auto}h1{font-size:clamp(32px,5vw,56px);letter-spacing:-.045em;line-height:1.16;margin:6px 0 20px}strong{font-size:24px;color:#12614a}p{white-space:pre-wrap}section{border-top:1px solid #cfd5cb;padding:14px 0;white-space:pre-wrap}b{display:block;font-size:13px;color:#627466}a{color:#15634c;text-decoration:none}footer{display:grid;gap:10px;text-align:center;padding:18px 0}.cta{padding:15px;background:#15634c;color:#fff;font-weight:700;border-radius:12px}small{color:#586960}@media(max-width:700px){article{grid-template-columns:1fr;padding:24px 0}img{max-height:45vh}footer{background:#f5f5ef}}`;
export function render(item, zip = false, locale) {
  const lang = normalize(locale);
  const t = (value) => esc(translate(lang, value));
  const picker = zip
    ? ""
    : Object.entries(languages)
        .map(([id, label]) =>
          id === lang
            ? `<span aria-current="true">${label}</span>`
            : `<a href="?lang=${id}" lang="${id}">${label}</a>`,
        )
        .join(" · ");
  const p = JSON.parse(item.live);
  const tg = `https://t.me/${item.username}?start=`;
  const code =
    item.id + "_" + item.revision + (lang === "zh" ? "" : "_" + lang);
  const digital = p.category === "digital";
  const title = digital
    ? "在 Telegram 咨询"
    : p.mode === "direct"
      ? "在 Telegram 下单"
      : "提交需求，等客服确认";
  const image = p.image
    ? `<img src="${zip ? "cover.jpg" : p.image}" alt="${esc(p.name)}">`
    : "";
  const html = `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(p.name)} · ${esc(p.store)}</title>${zip ? '<link rel="stylesheet" href="style.css">' : `<style>${css}</style>`}<main><nav>${picker}</nav><header><i></i>${esc(p.store)} ${item.demo ? "" : " · @" + esc(item.username)}</header><article class="${image ? "" : "basic"}">${image}<div><small>${t(digital ? "数字服务 · 仅咨询" : p.mode === "review" ? "下单后由客服确认 · 暂不付款" : "按所选数量计价")}</small><h1>${esc(p.name)}</h1><strong>${p.pricing === "ask" ? t("联系报价") : esc(amount(p)) + (p.pricing === "from" ? " " + t("起") : "") + " / " + esc(p.unit)}</strong><p>${esc(p.description)}</p><section><b>${t("交付及费用")}</b>${esc(p.delivery)}</section><section><b>${t("售后说明")}</b>${esc(p.policy)}</section>${p.contact ? `<section>${esc(p.contact)}</section>` : ""}${digital ? "" : `<section><b>${t("商家声明收款方")}</b>${esc(p.payee || "—")}<p>${t("请核对付款应用里的收款人和金额。商家未经平台认证，邮件不发付款码。")}</p><a href="https://bots.idoris.ai/trust?lang=${lang}#buyer" rel="noreferrer">${t("安全与信任")} ↗</a></section>`}<footer>${item.demo ? t("模拟商品 · 未连接 Telegram") : item.paused ? t("店铺已暂停接单") : `<a class="cta" href="${tg}p_${code}">${t(title)} ↗</a><a href="${tg}q_${code}">${t("联系店铺")}</a>`}</footer><small>v${item.revision} · ${t("最终价格请在 Telegram 确认")}</small></div></article></main></html>`;
  if (!zip)
    return new Response(html, {
      headers: {
        "Content-Type": "text/html;charset=utf-8",
        "Cache-Control": "no-store",
        "Content-Security-Policy":
          "default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      },
    });
  const files = {
    "index.html": strToU8(html),
    "style.css": strToU8(css),
    "README.txt": strToU8(
      translate(
        lang,
        "将解压后的全部文件上传到同一网站目录。修改商品后请重新下载。",
      ) +
        " v" +
        item.revision,
    ),
  };
  if (p.image)
    files["cover.jpg"] = Buffer.from(p.image.split(",")[1], "base64");
  return new Response(zipSync(files, { level: 0 }), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="product-${item.id}-v${item.revision}.zip"`,
      "Cache-Control": "no-store",
    },
  });
}
export async function page(e, id, shop = null, lang) {
  const item = await one(
    e,
    "SELECT p.*,s.username,s.paused FROM products p JOIN shops s ON s.id=p.shop WHERE p.id=? AND s.ready=1",
    id,
  );
  if (!shop && !item?.live)
    return new Response(translate(lang, "商品未发布或已下架"), {
      status: 404,
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  check(item?.live && (!shop || shop === item.shop), "商品未发布或已下架", 404);
  return render(item, !!shop, lang);
}
