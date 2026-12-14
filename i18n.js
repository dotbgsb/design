const LANGS = [
  ["en", "English"], ["zh", "中文"], ["hi", "हिन्दी"], ["es", "Español"], ["fr", "Français"],
  ["ar", "العربية"], ["bn", "বাংলা"], ["pt", "Português"], ["ru", "Русский"], ["id", "Bahasa Indonesia"],
];
const SKIP = new Set(["SCRIPT", "STYLE", "SVG", "CODE", "PRE", "TEXTAREA"]);
const ATTRS = ["title", "aria-label", "placeholder", "alt"];
let dict = null;
const tr = (s) => (dict && dict.get(s)) || s;
window.t = tr;

const originals = new WeakMap();
const walk = (root) => {
  const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      for (let p = n.parentElement; p; p = p.parentElement) {
        if (SKIP.has(p.tagName.toUpperCase()) || p.hasAttribute("data-no-i18n")) return NodeFilter.FILTER_REJECT;
      }
      return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  for (let n; (n = it.nextNode());) {
    if (!originals.has(n)) originals.set(n, n.nodeValue);
    const src = originals.get(n);
    const key = src.split(/\s+/).filter(Boolean).join(" ");
    const lead = src.match(/^\s*/)[0];
    const tail = src.match(/\s*$/)[0];
    const out = tr(key);
    n.nodeValue = (/^[,.;:!?،。，、।]/.test(out) ? "" : lead) + out + tail;
  }
  for (const el of root.querySelectorAll("*")) {
    for (const a of ATTRS) {
      if (!el.hasAttribute(a)) continue;
      const k = `data-i18n-${a}`;
      if (!el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(a));
      el.setAttribute(a, tr(el.getAttribute(k)));
    }
  }
};

const apply = async (lang) => {
  dict = null;
  if (lang !== "en") {
    try {
      const [src, dst] = await Promise.all(["en", lang].map((l) => fetch(`i18n/${l}.json`).then((r) => r.json())));
      dict = new Map(src.map((s, i) => [s, dst[i] ?? s]));
    } catch { dict = null; }
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  walk(document.body);
  try { localStorage.setItem("bgsb-lang", lang); } catch {}
  document.dispatchEvent(new CustomEvent("bgsb:lang", { detail: lang }));
};

const pick = () => {
  let stored = null;
  try { stored = localStorage.getItem("bgsb-lang"); } catch {}
  const codes = LANGS.map(([c]) => c);
  const param = new URLSearchParams(location.search).get("lang");
  if (param && codes.includes(param)) return param;
  if (stored && codes.includes(stored)) return stored;
  for (const l of navigator.languages || [navigator.language]) {
    const c = l.toLowerCase().split("-")[0];
    if (codes.includes(c)) return c;
  }
  return "en";
};

const select = document.getElementById("lang");
if (select) {
  select.innerHTML = LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join("");
  select.addEventListener("change", () => apply(select.value));
}
const initial = pick();
if (select) select.value = initial;
apply(initial);
