import { lang, t, localize } from "./directory.js";
const $ = (id) => document.getElementById(id);
const escape = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const form = $("product"),
  f = form.elements;
let key = sessionStorage.getItem("key") || "",
  demo = false,
  profile = {},
  current = {},
  image = "",
  list = [],
  timer,
  poll,
  saving,
  dirty = false;
const initial = {
  name: t("夏日橙光 · 鲜花束"),
  store: t("小满花店"),
  payee: t("小满花店"),
  description: t(
    "橙色非洲菊搭配季节绿叶。含手写卡片与礼品包装，可自选祝福语。",
  ),
  currency: "CNY",
  category: "physical",
  price: "128",
  unit: t("束"),
  pricing: "fixed",
  mode: "review",
  question: t("希望哪天自取？"),
  delivery: t("下单后由店员确认时间，门店自取，无额外费用。"),
  policy: t("提前一天联系店铺，可免费修改取花时间。"),
};
function toast(msg) {
  $("toast").textContent = t(msg);
  $("toast").hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($("toast").hidden = true), 5000);
}
function modal(title, html) {
  $("content").innerHTML = `<h2>${title}</h2>${html}`;
  $("modal").showModal();
}
document.querySelector(".close").onclick = () => $("modal").close();
window.addEventListener("unhandledrejection", (event) => {
  event.preventDefault();
  toast(event.reason?.message || t("操作失败，请刷新重试"));
});
async function api(action, body = {}, binary = false) {
  const r = await fetch("/api/" + action, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key,
    },
    body: JSON.stringify(body),
  });
  if (r.ok && binary) return r.blob();
  const data = await r.json().catch(() => {
    throw Error(t("服务暂不可用，请刷新重试"));
  });
  if (!r.ok) {
    if (r.status === 401) {
      sessionStorage.clear();
      key = "";
      clearInterval(poll);
    }
    const message = t(data.error || "操作失败，请刷新重试");
    throw Error(
      lang !== "zh" && /\p{Script=Han}/u.test(message)
        ? t("操作失败，请刷新重试") + " (" + r.status + ")"
        : message,
    );
  }
  return data;
}
$("guide").onclick = $("help").onclick = () =>
  modal(
    t("连接你的 Bot"),
    `<p><a class="link" href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather ↗</a> · /newbot</p><p>${t("新建专用机器人，将 Token 粘贴到本页。核对私聊中的数字，确认收到测试单后发布商品。")}</p><p>/orders · ${t("订单记录")}<br>/manage · ${t("商品管理")}</p>`,
  );
$("privacy").onclick = () =>
  window.open("/trust?lang=" + lang + "#merchant", "_blank", "noopener");
$("session").onclick = async () => {
  if (!key && !demo)
    return modal(
      t("管理已有店铺"),
      `<p>${t("用接单账号向机器人发送 /manage，点击私聊中的一次性链接。")}</p>`,
    );
  if (dirty && !confirm(t("离开后将丢失未保存的更改，确定退出？"))) return;
  if (key && !demo) await api("logout").catch(() => {});
  sessionStorage.clear();
  location.assign("/saleportgram");
};
$("reveal").onclick = () => {
  const show = $("token").type === "password";
  $("token").type = show ? "text" : "password";
  $("reveal").textContent = show ? t("隐藏") : t("显示");
};
const chat = document.querySelector(".chat"),
  first = chat.innerHTML;
const slides = [
  first,
  `<div class="bubble">周六下午可以取花吗？</div><div class="message"><b>小满花店</b><p>可以，下午三点来取。需要附赠祝福卡吗？</p></div><div class="bubble">好呀，谢谢！</div><div class="message"><strong>确认订单</strong><p>夏日橙光 × 1 束<br>周六 15:00 门店自取</p><b>¥ 128.00</b></div><div class="fakeButton">接受报价</div>`,
  `<div class="message"><strong>等待商家核款</strong><p>已通知店铺核对，请勿重复付款。</p></div><div class="message"><b>✓ 已确认收款</b><p>夏日橙光 × 1 束<br>实收 ¥ 128.00<br>周六 15:00 门店自取</p></div><div class="fakeButton">联系店铺</div>`,
];
let slide = 0;
function carousel(d) {
  slide = (slide + d + 3) % 3;
  chat.innerHTML = slides[slide];
  if (slide) localize(chat);
  document.querySelector(".stageTop span:last-child").textContent =
    `0${slide + 1}  /  03`;
  document.querySelector(".stageFoot strong").textContent = [
    t("商品展示"),
    t("客服确认"),
    t("收款与交付"),
  ][slide];
}
$("prev").onclick = () => carousel(-1);
$("next").onclick = () => carousel(1);
function setKey(k) {
  key = k;
  sessionStorage.setItem("key", k);
}
$("connect").onsubmit = async (event) => {
  event.preventDefault();
  $("launch").disabled = true;
  try {
    const d = await api("connect", { token: $("token").value.trim() });
    if (d.reconnected) return toast("已恢复连接，请用原接单账号发送 /manage");
    setKey(d.key);
    sessionStorage.setItem("bind", d.link);
    await enter();
  } finally {
    $("token").value = "";
    $("launch").disabled = false;
  }
};
$("renew").onclick = async () => {
  const d = await api("bind");
  sessionStorage.setItem("bind", d.link);
  await refresh();
};
$("confirm").onclick = async () => {
  await api("confirm", { code: profile.code });
  await refresh();
};
async function refresh() {
  profile = await api("status");
  if (profile.ready) {
    clearInterval(poll);
    sessionStorage.removeItem("bind");
    return desk();
  }
  $("connect").hidden = $("demo").hidden = true;
  $("binding").hidden = false;
  $("session").textContent = t("退出");
  $("hint").textContent = profile.bound
    ? t("请在 Telegram 测试单中点「已收到」。未收到可重新发送。")
    : profile.code
      ? t("请确认 Telegram 私聊中的核对码为 ") + profile.code
      : "@" + profile.username + t(" 已启动。使用接收订单的个人账号打开链接。");
  $("bind").hidden = !!(
    profile.code ||
    profile.bound ||
    !sessionStorage.getItem("bind")
  );
  $("bind").href = sessionStorage.getItem("bind") || "#";
  $("renew").hidden = profile.bound;
  $("confirm").hidden = !profile.code && !profile.bound;
  $("confirm").textContent = profile.bound
    ? t("重新发送测试单")
    : t("核对一致，发送测试单");
}
async function enter() {
  try {
    await refresh();
    if (!profile.ready)
      poll = setInterval(
        () => refresh().catch((err) => toast(err.message)),
        3500,
      );
  } catch (err) {
    toast(err.message);
  }
}
$("demo").onclick = () => {
  location.hash = "demo";
  demo = true;
  profile = { name: t("小满花店") };
  desk();
};
async function desk() {
  $("start").hidden = true;
  $("desk").hidden = false;
  $("session").textContent = demo ? t("退出演示") : t("退出管理");
  $("account").textContent = demo
    ? t("DEMO · 本地演示")
    : "@" + profile.username;
  $("status").textContent = demo
    ? t("可试填商品、模拟下单和下载页面，不会对外发布。")
    : (profile.paused ? t("暂停接单") : t("托管运行中")) +
      (profile.mail ? t(" · 已启用邮件") : t(" · 仅 Telegram 通知"));
  $("pause").textContent = profile.paused ? t("恢复接单") : t("暂停接单");
  $("disconnect").hidden =
    $("pause").hidden =
    $("rotate").hidden =
    $("orders").hidden =
      demo;
  $("save").textContent = demo ? t("保存到本页") : t("保存草稿");
  $("publish").textContent = demo ? t("模拟下单 →") : t("发布商品 ↗");
  await reload();
  await load(list[0]?.id);
}
async function reload() {
  if (!demo) list = (await api("list")).items;
  $("products").innerHTML =
    list
      .map(
        (p) =>
          `<option value="${p.id}">${escape(p.name || t("未命名"))} · ${p.published ? t("已发布") : t("草稿")}</option>`,
      )
      .join("") + `<option value="">${t("新商品")}</option>`;
}
async function load(id) {
  clearTimeout(saving);
  current = id
    ? demo
      ? list.find((p) => p.id === id)
      : { id, ...(await api("get", { id })) }
    : {};
  const draft =
    current.draft ||
    (demo && !list.length ? initial : { store: profile.name, unit: t("件") });
  form.reset();
  for (const [name, value] of Object.entries(draft))
    if (name !== "image" && f[name]) f[name].value = value;
  image = draft.image || "";
  $("products").value = id || "";
  dirty = false;
  preview();
}
function read() {
  return Object.fromEntries(
    [...Object.keys(initial), "contact"]
      .map((name) => [name, f[name].value.trim()])
      .concat([["image", image]]),
  );
}
function preview() {
  const digital = f.category.value === "digital";
  $("payeeLabel").hidden = $("payeeHint").hidden = digital;
  f.payee.required = !digital;
  f.mode.disabled = digital || f.pricing.value !== "fixed";
  if (f.mode.disabled) f.mode.value = "review";
  f.price.disabled = f.pricing.value === "ask";
  const p = read(),
    esc = escape;
  $("clear").hidden = !image;
  $("sample").innerHTML =
    `<b>● &nbsp; ${esc(p.store || t("店铺名称"))}</b>${image ? `<img src="${image}" alt="">` : ""}<h2>${esc(p.name || t("你的商品名称"))}</h2><strong>${p.pricing === "ask" ? t("联系报价") : esc(p.currency) + " " + (p.price ? Number(p.price).toFixed(2) : "—") + (p.pricing === "from" ? t(" 起") : "") + " / " + esc(p.unit)}</strong><p>${esc(p.description || t("填写商品说明，右侧将同步预览。"))}</p><small>${t("交付及费用")}</small><p>${esc(p.delivery || "—")}</p><small>${t("售后说明")}</small><p>${esc(p.policy || "—")}</p><p>${esc(p.contact)}</p>${!digital ? `<small>${t("商家声明收款方")}</small><p>${esc(p.payee || "—")}</p>` : ""}<div class="primary">${digital ? t("在 Telegram 咨询") : p.mode === "direct" ? t("在 Telegram 下单") : t("提交需求，等客服确认")} ↗</div>`;
  $("revision").textContent = dirty
    ? t("编辑中")
    : current.published
      ? t("已发布 · v") + current.revision
      : current.id
        ? t("草稿已保存")
        : t("新商品");
  $("published").hidden = !demo && !current.published;
  for (const name of ["copy", "view", "hide"]) $(name).hidden = demo;
  $("view").href = "/p/" + current.id + "?lang=" + lang;
  $("note").textContent = demo
    ? t("演示包不连接真实 Bot。正式发布后，下载的页面可放到自己的网站。")
    : current.published
      ? t(
          "链接和 ZIP 对应最后发布版本。重新发布后请替换自有网站上的文件，并在 Telegram 重新启用自动提醒。",
        )
      : t("发布后可分享独立商品页，或下载静态 ZIP。");
}
function edited() {
  dirty = true;
  preview();
  clearTimeout(saving);
  if (!demo)
    saving = setTimeout(
      () => save(false, true).catch((err) => toast(err.message)),
      1500,
    );
}
form.oninput = edited;
$("clear").onclick = () => {
  image = "";
  $("file").value = "";
  edited();
};
$("file").onchange = async () => {
  const file = $("file").files[0];
  if (!file) return;
  if (file.size > 12000000) return toast("请选择 12 MB 以内的图片");
  const bmp = await createImageBitmap(file),
    c = document.createElement("canvas");
  const ratio = Math.min(1, 940 / Math.max(bmp.width, bmp.height));
  c.width = bmp.width * ratio;
  c.height = bmp.height * ratio;
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  let src = c.toDataURL("image/jpeg", 0.8);
  if (src.length > 360000) src = c.toDataURL("image/jpeg", 0.48);
  if (src.length > 360000) return toast("图片过大，请换一张");
  image = src;
  edited();
};
let queue = Promise.resolve();
function save(publish = false, quiet = false) {
  clearTimeout(saving);
  const task = async () => {
    const product = read();
    if (demo) {
      current = {
        id: current.id || crypto.randomUUID(),
        draft: product,
        name: product.name,
      };
      list = [current, ...list.filter((p) => p.id !== current.id)];
    } else {
      const d = await api(publish ? "publish" : "save", {
        product,
        id: current.id,
        revision: current.revision,
      });
      current = { ...current, ...d, published: current.published || publish };
    }
    dirty = JSON.stringify(product) !== JSON.stringify(read());
    await reload();
    $("products").value = current.id;
    preview();
    if (!quiet)
      toast(publish ? t("商品已发布，可复制链接或下载 ZIP") : t("草稿已保存"));
  };
  queue = queue.then(task, task);
  return queue;
}
$("save").onclick = () => save();
async function changeProduct(id) {
  if (dirty) await save(false, true);
  else await queue;
  await load(id);
}
$("products").onchange = () => changeProduct($("products").value);
$("add").onclick = () => changeProduct("");
form.onsubmit = async (event) => {
  event.preventDefault();
  if (demo) {
    const p = read();
    const review = p.mode === "review";
    modal(
      t("模拟订单"),
      `<p>${escape(p.name)} × 1 ${escape(p.unit)}</p><strong>${p.category === "digital" ? t("仅开放咨询") : review ? t("待客服确认 · 暂不用付款") : escape(p.currency) + " " + Number(p.price).toFixed(2) + t(" · 待发付款通知")}</strong><p>${p.category === "digital" ? t("客户可以与销售私聊。") : review ? t("客服回复交期和总额。接受报价后，在原 Bot 核对收款方。") : t("客户核对收款方和金额后付款，商家查账后确认。")}</p>
`,
    );
    if (p.category !== "digital") {
      const content = $("content");
      const summary = document.createElement("p");
      summary.textContent = t("商家声明收款方") + " · " + p.payee;
      const mismatch = document.createElement("button");
      mismatch.className = "outline";
      mismatch.id = "mismatch";
      mismatch.textContent = t("收款信息不符，暂停付款");
      mismatch.onclick = () =>
        modal(
          t("模拟订单") + " · " + t("付款暂停"),
          `<p>${t("请勿付款。请通过原有可信联系方式确认，已扣款请立即联系支付机构。")}</p><a class="link" target="_blank" rel="noopener" href="/trust?lang=${lang}#buyer">${t("安全与信任")} ↗</a>`,
        );
      content.append(summary, mismatch);
    }
    return;
  }
  $("publish").disabled = true;
  try {
    await save(true);
  } finally {
    $("publish").disabled = false;
  }
};
$("copy").onclick = async () => {
  await navigator.clipboard.writeText($("view").href);
  toast("商品链接已复制");
};
$("download").onclick = async () => {
  if (demo && !form.reportValidity()) return;
  const blob = await api(
    demo ? "demo" : "export",
    demo ? { product: read(), lang } : { id: current.id, lang },
    true,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = demo ? "demo.zip" : current.id + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("hide").onclick = async () => {
  if (!confirm(t("下架后暂停此商品的新订单，继续吗？"))) return;
  await queue;
  await api("hide", { id: current.id, revision: current.revision });
  await reload();
  await load(current.id);
};
$("pause").onclick = async () => {
  await api("pause", { paused: !profile.paused });
  profile.paused = !profile.paused;
  $("pause").textContent = profile.paused ? t("恢复接单") : t("暂停接单");
  $("status").textContent = profile.paused ? t("暂停接单") : t("托管运行中");
};
$("rotate").onclick = () => {
  modal(
    t("更换托管密钥"),
    `<p>${t("只接受同一个 Bot 的新 Token。")}</p><input id="replacement" type="password" autocomplete="off"><button class="primary" id="update">${t("确认更换")}</button><p id="err"></p>`,
  );
  $("update").onclick = async () => {
    try {
      await api("rotate", { token: $("replacement").value });
      $("modal").close();
      toast("已更新 Token");
    } catch (err) {
      $("err").textContent = err.message;
    } finally {
      $("replacement").value = "";
    }
  };
};
$("orders").onclick = async () => {
  const { orders } = await api("list");
  modal(
    t("近期订单"),
    orders
      .map(
        (o) =>
          `<div class="order"><b>${escape(t(o.status))}</b> · #${o.id}<br>${escape(o.name)} × ${o.quantity} · ${o.amount ? escape(o.currency) + " " + (o.amount / 100).toFixed(2) : t("待定价")}<small>${new Date(o.created * 1000).toLocaleString(lang)} ${o.mail ? t(" · 邮件 ") + escape(o.mail) : ""}</small></div>`,
      )
      .join("") ||
      `<p>${t("暂无订单。请在 Telegram 私聊中使用 /orders 处理订单。")}</p>`,
  );
};
$("disconnect").onclick = async () => {
  const username = prompt(
    t(
      "解除后商品下架，Token 从在线库移除，所有会话退出。订单保留。请输入 Bot 用户名确认。",
    ) +
      " @" +
      profile.username,
  );
  if (username === null) return;
  await api("disconnect", { username: username.trim().replace(/^@/, "") });
  sessionStorage.clear();
  location.assign("/saleportgram");
};
async function init() {
  const login = new URLSearchParams(location.hash.slice(1)).get("login");
  if (login) {
    history.replaceState(null, "", "/saleportgram");
    setKey((await api("login", { code: login })).key);
  }
  if (key) await enter();
  else if (location.hash === "#demo") await $("demo").onclick();
}
addEventListener("languagechange-request", (event) => {
  if ((dirty || demo) && !confirm(t("离开后将丢失未保存的更改，确定退出？")))
    event.preventDefault();
});
init();
