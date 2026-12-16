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
  name: "夏日橙光 · 鲜花束",
  store: "小满花店",
  description: "橙色非洲菊搭配季节绿叶。含手写卡片与礼品包装，可自选祝福语。",
  currency: "CNY",
  category: "physical",
  price: "128",
  unit: "束",
  pricing: "fixed",
  mode: "review",
  question: "希望哪天自取？",
  delivery: "下单后由店员确认时间，门店自取，无额外费用。",
  policy: "提前一天联系店铺，可免费修改取花时间。",
};
function toast(msg) {
  $("toast").textContent = msg;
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
  toast(event.reason?.message || "操作失败，请刷新重试");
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
    throw Error("服务暂不可用，请刷新重试");
  });
  if (!r.ok) {
    if (r.status === 401) {
      sessionStorage.clear();
      key = "";
      clearInterval(poll);
    }
    throw Error(data.error);
  }
  return data;
}
$("guide").onclick = $("help").onclick = () =>
  modal(
    "连接你的 Bot",
    `<p>1. 打开 Telegram 官方 <a class="link" href="https://t.me/BotFather" target="_blank" rel="noreferrer">@BotFather ↗</a>，发送 /newbot，按提示设置名称和用户名。</p><p>2. 将它返回的 Bot Token 粘贴到此页。请勿使用仍在其他服务上运行的 Bot。</p><p>3. 打开绑定链接，在本人私聊和网页核对数字，确认试收消息。</p><p>4. 填写商品、价格与交付说明，发布后分享页面或下载到自己的网站。</p><p>在 Bot 私聊中发送 /orders 查单，/manage 管理店铺，/start 配置收款码。</p>`,
  );
$("privacy").onclick = () =>
  modal(
    "隐私与数据",
    "<p>平台加密保存 Bot Token，用于收发消息和维护回调。订单、聊天标识、商品与核款记录存于平台数据库。仅公开已发布的商品资料。</p><p>请勿上传银行卡密码或证件。验证邮箱后可接收付款通知，发送 /forget 可取消后续订单的邮箱授权。可通过 BotFather 撤销 Token。</p>",
  );
$("session").onclick = async () => {
  if (!key && !demo)
    return modal(
      "管理已有店铺",
      "<p>打开已绑定的 Telegram 机器人，用接单账号发送 <b>/manage</b>。点击私聊中的一次性链接返回管理页。</p>",
    );
  if (dirty && !confirm("离开后将丢失未保存的更改，确定退出？")) return;
  if (key && !demo) await api("logout").catch(() => {});
  sessionStorage.clear();
  location.assign("/");
};
$("reveal").onclick = () => {
  const show = $("token").type === "password";
  $("token").type = show ? "text" : "password";
  $("reveal").textContent = show ? "隐藏" : "显示";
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
  document.querySelector(".stageTop span:last-child").textContent =
    `0${slide + 1}  /  03`;
  document.querySelector(".stageFoot strong").textContent = [
    "商品展示",
    "客服确认",
    "收款与交付",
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
  $("session").textContent = "退出";
  $("hint").textContent = profile.bound
    ? "请在 Telegram 测试单中点「已收到」。未收到可重新发送。"
    : profile.code
      ? "请确认 Telegram 私聊中的核对码为 " + profile.code
      : "@" + profile.username + " 已启动。使用接收订单的个人账号打开链接。";
  $("bind").hidden = !!(
    profile.code ||
    profile.bound ||
    !sessionStorage.getItem("bind")
  );
  $("bind").href = sessionStorage.getItem("bind") || "#";
  $("renew").hidden = profile.bound;
  $("confirm").hidden = !profile.code && !profile.bound;
  $("confirm").textContent = profile.bound
    ? "重新发送测试单"
    : "核对一致，发送测试单";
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
  demo = true;
  profile = { name: "小满花店" };
  desk();
};
async function desk() {
  $("start").hidden = true;
  $("desk").hidden = false;
  $("session").textContent = demo ? "退出演示" : "退出管理";
  $("account").textContent = demo ? "DEMO · 本地演示" : "@" + profile.username;
  $("status").textContent = demo
    ? "可试填商品、模拟下单和下载页面，不会对外发布。"
    : (profile.paused ? "暂停接单" : "托管运行中") +
      (profile.mail ? " · 已启用邮件" : " · 仅 Telegram 通知");
  $("pause").textContent = profile.paused ? "恢复接单" : "暂停接单";
  $("pause").hidden = $("rotate").hidden = $("orders").hidden = demo;
  $("save").textContent = demo ? "保存到本页" : "保存草稿";
  $("publish").textContent = demo ? "模拟下单 →" : "发布商品 ↗";
  await reload();
  await load(list[0]?.id);
}
async function reload() {
  if (!demo) list = (await api("list")).items;
  $("products").innerHTML =
    list
      .map(
        (p) =>
          `<option value="${p.id}">${escape(p.name || "未命名")} · ${p.published ? "已发布" : "草稿"}</option>`,
      )
      .join("") + '<option value="">新商品</option>';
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
    (demo && !list.length ? initial : { store: profile.name, unit: "件" });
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
  f.mode.disabled = digital || f.pricing.value !== "fixed";
  if (f.mode.disabled) f.mode.value = "review";
  f.price.disabled = f.pricing.value === "ask";
  const p = read(),
    esc = escape;
  $("clear").hidden = !image;
  $("sample").innerHTML =
    `<b>● &nbsp; ${esc(p.store || "店铺名称")}</b>${image ? `<img src="${image}" alt="商品图片">` : ""}<h2>${esc(p.name || "你的商品名称")}</h2><strong>${p.pricing === "ask" ? "联系报价" : esc(p.currency) + " " + (p.price ? Number(p.price).toFixed(2) : "—") + (p.pricing === "from" ? " 起" : "") + " / " + esc(p.unit)}</strong><p>${esc(p.description || "填写商品说明，右侧将同步预览。")}</p><small>交付及费用</small><p>${esc(p.delivery || "—")}</p><small>售后说明</small><p>${esc(p.policy || "—")}</p><p>${esc(p.contact)}</p><div class="primary">${digital ? "在 Telegram 咨询" : p.mode === "direct" ? "在 Telegram 下单" : "提交需求，等客服确认"} ↗</div>`;
  $("revision").textContent = dirty
    ? "编辑中"
    : current.published
      ? "已发布 · v" + current.revision
      : current.id
        ? "草稿已保存"
        : "新商品";
  $("published").hidden = !demo && !current.published;
  for (const name of ["copy", "view", "hide"]) $(name).hidden = demo;
  $("view").href = "/p/" + current.id;
  $("note").textContent = demo
    ? "演示包不连接真实 Bot。正式发布后，下载的页面可放到自己的网站。"
    : current.published
      ? "链接和 ZIP 对应最后发布版本。重新发布后请替换自有网站上的文件，并在 Telegram 重新启用自动发码。"
      : "发布后可分享独立商品页，或下载静态 ZIP。";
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
      toast(publish ? "商品已发布，可复制链接或下载 ZIP" : "草稿已保存");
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
      "模拟订单",
      `<p>${escape(p.name)} × 1 ${escape(p.unit)}</p><strong>${p.category === "digital" ? "仅开放咨询" : review ? "待客服确认 · 暂不用付款" : escape(p.currency) + " " + Number(p.price).toFixed(2) + " · 待发付款通知"}</strong><p>${p.category === "digital" ? "客户可以与销售私聊。" : review ? "客户获得订单号。客服回复交期和最终总额，客户接受报价后再发送收款码。" : "客户确认总额后，商家可以发送收款码。实际到账后由销售二次确认。"}</p>
`,
    );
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
    demo ? { product: read() } : { id: current.id },
    true,
  );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = demo ? "demo.zip" : current.id + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$("hide").onclick = async () => {
  if (!confirm("下架后暂停此商品的新订单，继续吗？")) return;
  await queue;
  await api("hide", { id: current.id, revision: current.revision });
  await reload();
  await load(current.id);
};
$("pause").onclick = async () => {
  await api("pause", { paused: !profile.paused });
  profile.paused = !profile.paused;
  $("pause").textContent = profile.paused ? "恢复接单" : "暂停接单";
  $("status").textContent = profile.paused ? "暂停接单" : "托管运行中";
};
$("rotate").onclick = () => {
  modal(
    "更换托管密钥",
    '<p>只接受同一个 Bot 的新 Token。</p><input id="replacement" type="password" autocomplete="off"><button class="primary" id="update">确认更换</button><p id="err"></p>',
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
    "近期订单",
    orders
      .map(
        (o) =>
          `<div class="order"><b>${escape(o.status)}</b> · #${o.id}<br>${escape(o.name)} × ${o.quantity} · ${o.amount ? escape(o.currency) + " " + (o.amount / 100).toFixed(2) : "待定价"}<small>${new Date(o.created * 1000).toLocaleString()} ${o.mail ? " · 邮件 " + escape(o.mail) : ""}</small></div>`,
      )
      .join("") ||
      "<p>暂无订单。请在 Telegram 私聊中使用 /orders 处理订单。</p>",
  );
};
async function init() {
  const login = new URLSearchParams(location.hash.slice(1)).get("login");
  if (login) {
    history.replaceState(null, "", "/");
    setKey((await api("login", { code: login })).key);
  }
  if (key) await enter();
  else if (location.hash === "#demo") await $("demo").onclick();
}
init();
