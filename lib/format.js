// المبالغ بتيجي من الـ API بأصغر وحدة (قرش)، وبتتعرض هنا بالعملة
export const money = (c) => ((c || 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const toCents = (v) => Math.round((parseFloat(v) || 0) * 100);
export const today = () => new Date().toISOString().slice(0, 10);
export const cls = (...a) => a.filter(Boolean).join(" ");

export const ACCOUNT_TYPES = { asset: "أصول", liability: "التزامات", equity: "حقوق ملكية", revenue: "إيرادات", expense: "مصروفات" };
// الحسابات اللي ينفع يتسجل عليها (مش رئيسية)
export const leafAccounts = (list = []) => { const p = new Set(list.map((a) => a.parent_id).filter(Boolean)); return list.filter((a) => !p.has(a.id)); };
// رابط واتساب برسالة جاهزة. الرقم المحلي (اللي بيبدأ بصفر) بيتحول لدولي بكود الدولة من الإعدادات
export function waLink(phone, text, cc = "966") {
  let p = String(phone || "").replace(/[^\d+]/g, "");
  if (p.startsWith("+")) p = p.slice(1);
  else if (p.startsWith("00")) p = p.slice(2);
  else if (p.startsWith("0")) p = cc + p.slice(1);
  else if (p && p.length <= 10) p = cc + p;
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}
export const addDaysISO = (d, n) => new Date(Date.parse(d + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);
