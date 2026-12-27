// الترجمة: البرنامج مكتوب بالعربي، والمترجم ده بيبدّل النصوص على الشاشة للغة المختارة وقت التشغيل
// (عن طريق قاموس lib/i18n-dict.json). النصوص اللي فيها أرقام أو أسماء متغيرة بتتطابق بقوالب {0} {1}.
export const LANGS = {
  ar: { label: "العربية", dir: "rtl" },
  en: { label: "English", dir: "ltr" },
  fr: { label: "Français", dir: "ltr" },
  de: { label: "Deutsch", dir: "ltr" },
  es: { label: "Español", dir: "ltr" },
};
export const LANG_KEY = "hola_lang";
// لغة البرنامج لما المستخدم ما يكونش اختار لغة على الجهاز (السكريبت اللي في app/layout.js لازم يمشي معاها)
export const DEFAULT_LANG = "en";

// العملات: الكود، الرمز العربي، الرمز اللاتيني، والاسم بكل لغة
export const CURRENCIES = [
  ["EGP", "ج.م", "EGP", { ar: "جنيه مصري", en: "Egyptian Pound", fr: "Livre égyptienne", de: "Ägyptisches Pfund", es: "Libra egipcia" }],
  ["SAR", "ر.س", "SAR", { ar: "ريال سعودي", en: "Saudi Riyal", fr: "Riyal saoudien", de: "Saudi-Riyal", es: "Riyal saudí" }],
  ["QAR", "ر.ق", "QAR", { ar: "ريال قطري", en: "Qatari Riyal", fr: "Riyal qatari", de: "Katar-Riyal", es: "Riyal catarí" }],
  ["AED", "د.إ", "AED", { ar: "درهم إماراتي", en: "UAE Dirham", fr: "Dirham des EAU", de: "VAE-Dirham", es: "Dírham de los EAU" }],
  ["KWD", "د.ك", "KWD", { ar: "دينار كويتي", en: "Kuwaiti Dinar", fr: "Dinar koweïtien", de: "Kuwait-Dinar", es: "Dinar kuwaití" }],
  ["MAD", "د.م.", "MAD", { ar: "درهم مغربي", en: "Moroccan Dirham", fr: "Dirham marocain", de: "Marokkanischer Dirham", es: "Dírham marroquí" }],
  ["DZD", "د.ج", "DZD", { ar: "دينار جزائري", en: "Algerian Dinar", fr: "Dinar algérien", de: "Algerischer Dinar", es: "Dinar argelino" }],
  ["JOD", "د.أ", "JOD", { ar: "دينار أردني", en: "Jordanian Dinar", fr: "Dinar jordanien", de: "Jordanischer Dinar", es: "Dinar jordano" }],
  ["USD", "$", "$", { ar: "دولار أمريكي", en: "US Dollar", fr: "Dollar américain", de: "US-Dollar", es: "Dólar estadounidense" }],
  ["EUR", "€", "€", { ar: "يورو", en: "Euro", fr: "Euro", de: "Euro", es: "Euro" }],
  ["GBP", "£", "£", { ar: "جنيه إسترليني", en: "British Pound", fr: "Livre sterling", de: "Britisches Pfund", es: "Libra esterlina" }],
];

const AR = /[؀-ۿ]/;
let lang = DEFAULT_LANG;
let exact = null, patterns = null, cache = null, observer = null;

export function getLang() {
  if (typeof window === "undefined") return DEFAULT_LANG;
  return LANGS[localStorage.getItem(LANG_KEY)] ? localStorage.getItem(LANG_KEY) : lang;
}
export const getDir = () => LANGS[getLang()].dir;

// تغيير اللغة: بنحفظها ونعيد تحميل الصفحة عشان كل حاجة تبدأ نظيفة باللغة الجديدة
export function setLang(l) {
  if (!LANGS[l]) return;
  localStorage.setItem(LANG_KEY, l);
  window.location.reload();
}

const norm = (s) => s.replace(/\s+/g, " ").trim();
const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, "\\$&");

async function loadDict(l) {
  const d = (await import("./i18n-dict.json")).default;
  exact = new Map(); patterns = []; cache = new Map();
  d.keys.forEach((k, i) => {
    const t = d[l][i];
    if (!t) return;
    if (/\{\d\}/.test(k)) {
      // القالب ده بيتحول لتعبير نمطي: كل {n} = أي نص
      const order = [...k.matchAll(/\{(\d)\}/g)].map((m) => +m[1]);
      const re = new RegExp("^" + esc(k).replace(/\\\{\d\\\}|\{\d\}/g, "(.+?)") + "$");
      patterns.push([re, order, t, k.replace(/\{\d\}/g, "").length]);
    } else exact.set(k, t);
  });
  patterns.sort((a, b) => b[3] - a[3]); // الأطول (الأدق) الأول
}

// بيترجم نص واحد، أو بيرجع null لو مش في القاموس
export function tr(text) {
  if (!exact || !text || !AR.test(text)) return null;
  if (cache.has(text)) return cache.get(text);
  const n = norm(text);
  let out = exact.get(n);
  if (out === undefined) {
    for (const [re, order, tpl] of patterns) {
      const m = n.match(re);
      if (!m) continue;
      const vals = {};
      order.forEach((idx, j) => { const v = m[j + 1]; vals[idx] = tr(v) ?? v; });
      out = tpl.replace(/\{(\d)\}/g, (_, i) => vals[i] ?? "");
      break;
    }
  }
  const res = out === undefined ? null : text.match(/^\s*/)[0] + out + text.match(/\s*$/)[0];
  if (cache.size > 20000) cache.clear();
  cache.set(text, res);
  return res;
}

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE"]);
const ATTRS = ["placeholder", "title", "aria-label"];
function doText(node) {
  const t = tr(node.nodeValue);
  if (t !== null && t !== node.nodeValue) node.nodeValue = t;
}
function doAttrs(el) {
  for (const a of ATTRS) {
    const v = el.getAttribute?.(a);
    if (v && AR.test(v)) { const t = tr(v); if (t !== null) el.setAttribute(a, t); }
  }
}
function walk(root) {
  if (root.nodeType === 3) return doText(root);
  if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.closest?.("[data-no-tr]")) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: (n) => (n.nodeType === 1 && (SKIP.has(n.tagName) || n.hasAttribute("data-no-tr")) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  for (let n = w.nextNode(); n; n = w.nextNode()) n.nodeType === 3 ? doText(n) : doAttrs(n);
}

// بيتشغل مرة واحدة: بيضبط الاتجاه، ولو اللغة مش عربي بيترجم الصفحة ويراقب أي تغيير فيها
export async function startI18n(defaultLang) {
  const saved = localStorage.getItem(LANG_KEY);
  lang = LANGS[saved] ? saved : LANGS[defaultLang] ? defaultLang : DEFAULT_LANG;
  document.documentElement.lang = lang;
  document.documentElement.dir = LANGS[lang].dir;
  const show = () => document.documentElement.removeAttribute("data-i18n-wait"); // app/layout.js بيخفي الصفحة لحد ما تتترجم
  if (lang === "ar" || observer) { show(); return lang; }
  try { await loadDict(lang); walk(document.body); } finally { show(); }
  if (document.title) { const t = tr(document.title); if (t) document.title = t; }
  observer = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  return lang;
}
