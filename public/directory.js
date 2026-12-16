import { languages, normalize, translate } from "./words.js";
const url = new URL(location.href);
const picker = document.getElementById("lang");
export const lang = normalize(
  url.searchParams.get("lang") || localStorage.getItem("language"),
);
export const t = (value) => translate(lang, value);
document.documentElement.lang = lang;
export function localize(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.parentElement?.matches("style,script")) continue;
    n.nodeValue = t(n.nodeValue);
  }
  for (const attr of ["aria-label", "placeholder", "alt"])
    for (const node of root.querySelectorAll("[" + attr + "]"))
      node.setAttribute(attr, t(node.getAttribute(attr)));
}
localize(document);
for (const a of document.querySelectorAll('a[href^="/"]')) {
  const link = new URL(a.href);
  if (lang !== "zh" || url.searchParams.has("lang"))
    link.searchParams.set("lang", lang);
  a.href = link.href;
}
for (const [id, label] of Object.entries(languages))
  picker.add(new Option(label, id));
picker.value = lang;
picker.onchange = () => {
  if (
    !dispatchEvent(new Event("languagechange-request", { cancelable: true }))
  ) {
    picker.value = lang;
    return;
  }
  localStorage.setItem("language", picker.value);
  const target = new URL(location.href);
  target.searchParams.set("lang", picker.value);
  location.assign(target);
};
const revision = document.getElementById("build");
if (revision)
  fetch("/healthz")
    .then((r) => r.json())
    .then(({ revision: sha }) => {
      if (!/^[a-f0-9]{40}$/.test(sha)) return;
      revision.href = "https://github.com/iDoris-ai/saleportgram/tree/" + sha;
      revision.textContent = "Git · " + sha.slice(0, 12) + " ↗";
      revision.hidden = false;
    })
    .catch(() => {});
