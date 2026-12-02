// الدول المتاحة في التسجيل: الكود، ومفتاح الاتصال، والعملة الأقرب
export const COUNTRIES = [
  ["EG", "+20"], ["SA", "+966"], ["AE", "+971"], ["QA", "+974"], ["KW", "+965"], ["BH", "+973"], ["OM", "+968"],
  ["JO", "+962"], ["LB", "+961"], ["IQ", "+964"], ["SY", "+963"], ["PS", "+970"], ["YE", "+967"], ["LY", "+218"],
  ["SD", "+249"], ["TN", "+216"], ["DZ", "+213"], ["MA", "+212"], ["MR", "+222"], ["TR", "+90"],
  ["US", "+1"], ["CA", "+1"], ["GB", "+44"], ["FR", "+33"], ["DE", "+49"], ["ES", "+34"], ["IT", "+39"], ["NL", "+31"],
];
export const dialOf = (c) => COUNTRIES.find(([k]) => k === c)?.[1] || "";
// اسم الدولة بلغة الواجهة الحالية (من المتصفح نفسه، من غير قاموس)
export function countryName(code, lang = "ar") {
  try { return new Intl.DisplayNames([lang], { type: "region" }).of(code) || code; } catch { return code; }
}
export const flag = (c) => c.replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
