"use client";
import { useState } from "react";
import { api } from "@/store/store";
import { Card, Empty, Field, Input, Loading, Tabs } from "@/components/ui";
import { cls, money, today } from "@/lib/format";

const cell = "px-3 py-2.5", num = "px-3 py-2.5 text-left tabular-nums";

const Row = ({ label, value, strong, head, tone, indent }) => (
  <tr className={cls(head && "bg-royal-50 text-royal-700", strong && "bg-slate-50", (strong || head) && "font-bold")}>
    <td className={cls(cell, indent && "ps-8")}>{label}</td>
    <td dir="ltr" className={cls(num, tone)}>{value === undefined ? "" : money(value)}</td>
  </tr>
);
const Section = ({ title, s }) => (
  <>
    <Row head label={title} />
    {s.rows.length ? s.rows.map((x) => <Row key={x.id} indent label={`${x.code} - ${x.name}`} value={x.amount} />) : <Row indent label="لا يوجد" />}
    <Row strong label={`إجمالي ${title}`} value={s.total} />
  </>
);
const Sheet = ({ children }) => <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100"><tbody>{children}</tbody></table>;

function Aged({ a, party }) {
  const heads = ["0 - 30 يوم", "31 - 60 يوم", "61 - 90 يوم", "91 - 120 يوم", "أكثر من 120 يوم"];
  if (!a.rows.length) return <Empty text="لا توجد مديونيات قائمة في التاريخ ده" />;
  return (
    <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
      <thead><tr className="whitespace-nowrap text-slate-500">
        <th className={cls(cell, "text-start")}>{party}</th>{heads.map((h) => <th key={h} className={num}>{h}</th>)}<th className={num}>الإجمالي</th>
      </tr></thead>
      <tbody>
        {a.rows.map((r) => (
          <tr key={r.id}><td className={cls(cell, "font-semibold")}>{r.contact}</td>
            {r.buckets.map((v, i) => <td key={i} dir="ltr" className={cls(num, i >= 2 && v && "text-flag")}>{v ? money(v) : "-"}</td>)}
            <td dir="ltr" className={cls(num, "font-bold")}>{money(r.total)}</td></tr>
        ))}
        <tr className="bg-slate-50 font-bold"><td className={cell}>الإجمالي</td>
          {a.totals.map((v, i) => <td key={i} dir="ltr" className={num}>{money(v)}</td>)}
          <td dir="ltr" className={cls(num, "text-flag")}>{money(a.total)}</td></tr>
      </tbody>
    </table>
  );
}

// فترات جاهزة: شهري، ربع سنوي، سنوي
function presets() {
  const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7);
  const pad = (n) => String(n).padStart(2, "0");
  const end = (yy, mm) => `${yy}-${pad(mm)}-${pad(new Date(yy, mm, 0).getDate())}`;
  const out = [["", "فترة مخصصة"], [`${y}-${pad(m)}-01|${t}`, "الشهر الحالي"]];
  const pm = m === 1 ? [y - 1, 12] : [y, m - 1];
  out.push([`${pm[0]}-${pad(pm[1])}-01|${end(pm[0], pm[1])}`, "الشهر اللي فات"]);
  for (let q = 1; q <= 4; q++) out.push([`${y}-${pad(q * 3 - 2)}-01|${end(y, q * 3)}`, `الربع ${["الأول", "الثاني", "الثالث", "الرابع"][q - 1]} ${y}`]);
  for (let q = 1; q <= 4; q++) out.push([`${y - 1}-${pad(q * 3 - 2)}-01|${end(y - 1, q * 3)}`, `الربع ${["الأول", "الثاني", "الثالث", "الرابع"][q - 1]} ${y - 1}`]);
  out.push([`${y}-01-01|${t}`, `سنة ${y} حتى اليوم`], [`${y - 1}-01-01|${y - 1}-12-31`, `سنة ${y - 1} كاملة`]);
  for (let k = 1; k <= 12; k++) { const mm = ((m - k - 1 + 24) % 12) + 1, yy = m - k <= 0 ? y - 1 : y; if (k > 1) out.push([`${yy}-${pad(mm)}-01|${end(yy, mm)}`, `شهر ${pad(mm)}/${yy}`]); }
  return out;
}

const pct = (v) => (v === null ? "-" : `${(v * 100).toFixed(1)}%`);
const LEVEL = { good: ["ممتاز", "bg-emerald-50 text-emerald-700 border-emerald-200"], ok: ["مقبول", "bg-amber-50 text-amber-700 border-amber-200"],
  bad: ["محتاج انتباه", "bg-flag-50 text-flag border-flag/30"], none: ["مفيش بيانات كفاية", "bg-slate-50 text-slate-500 border-slate-200"] };

function Profit({ p }) {
  const [by, setBy] = useState("products");
  const label = { products: "الصنف", customers: "العميل", reps: "المندوب" }[by];
  return (
    <>
      <div className="no-print mb-4"><Tabs value={by} onChange={setBy} tabs={[["products", "حسب الصنف"], ["customers", "حسب العميل"], ["reps", "حسب المندوب"]]} /></div>
      <div data-export-title={`الربحية ${label === "الصنف" ? "حسب الصنف" : label === "العميل" ? "حسب العميل" : "حسب المندوب"}`} />
      {!p[by].length ? <Empty text="مفيش مبيعات في الفترة دي" /> : (
        <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
          <thead><tr className="whitespace-nowrap text-slate-500"><th className={cls(cell, "text-start")}>{label}</th><th className={num}>الكمية</th><th className={num}>المبيعات</th><th className={num}>التكلفة</th><th className={num}>مجمل الربح</th><th className={num}>الهامش</th></tr></thead>
          <tbody>
            {p[by].map((g) => (
              <tr key={g.id}><td className={cls(cell, "font-semibold")}>{g.name}</td><td dir="ltr" className={num}>{g.qty}</td><td dir="ltr" className={num}>{money(g.revenue)}</td>
                <td dir="ltr" className={num}>{money(g.cost)}</td><td dir="ltr" className={cls(num, "font-bold", g.profit < 0 && "text-flag")}>{money(g.profit)}</td>
                <td dir="ltr" className={cls(num, g.margin < 0 ? "text-flag" : g.margin < 10 ? "text-amber-600" : "text-emerald-600")}>{g.margin}%</td></tr>
            ))}
            <tr className="bg-slate-50 font-bold"><td className={cell}>الإجمالي</td><td className={num} /><td dir="ltr" className={num}>{money(p.total.revenue)}</td><td dir="ltr" className={num}>{money(p.total.cost)}</td>
              <td dir="ltr" className={num}>{money(p.total.profit)}</td><td dir="ltr" className={num}>{p.total.margin}%</td></tr>
          </tbody>
        </table>
      )}
      <p className="mt-3 text-xs text-slate-400">مجمل الربح = المبيعات بعد خصم المرتجعات - تكلفة البضاعة المباعة (من غير الضريبة ومن غير المصروفات العامة).</p>
    </>
  );
}

function Ratios({ x }) {
  const show = (r) => (r.value === null ? "-" : r.fmt === "%" ? pct(r.value) : r.fmt === "d" ? `${Math.round(r.value)} يوم` : `${r.value.toFixed(2)} مرة`);
  return (
    <>
      <div className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {x.list.map((r) => (
          <div key={r.key} className={cls("rounded-xl border p-4", LEVEL[r.level][1])}>
            <div className="flex items-center justify-between gap-2"><p className="font-bold">{r.label}</p><span className="text-xs font-semibold">{LEVEL[r.level][0]}</span></div>
            <p dir="ltr" className="my-1 text-end text-2xl font-extrabold tabular-nums">{show(r)}</p>
            <p className="text-xs text-slate-600">{r.hint}</p>
          </div>
        ))}
      </div>
      <table className="hidden"><tbody>
        <tr><th>المؤشر</th><th>القيمة</th><th>التقييم</th><th>الشرح</th></tr>
        {x.list.map((r) => <tr key={r.key}><td>{r.label}</td><td>{show(r)}</td><td>{LEVEL[r.level][0]}</td><td>{r.hint}</td></tr>)}
      </tbody></table>
      <p className="mt-4 text-xs text-slate-400">الأصول المتداولة محسوبة تقريبيًا (النقدية + العملاء + المخزون + ضريبة المدخلات + سلف الموظفين)، والأيام محسوبة على طول الفترة المختارة ({Math.round(x.days)} يوم).</p>
    </>
  );
}

// ضريبة الدخل (مصر) / الزكاة (السعودية): تقدير على أساس أرصدة البرنامج، والمحاسب يقدر يعدّل البنود
const FIXED = /ثابت|معدات|سيار|مبان|مبنى|أثاث|اثاث|أراض|ارض|عقار|آلات|الات|أجهزة|اجهزة|إهلاك|اهلاك|استثمار طويل/;
// البداية حسب إعدادات الشركة: لو نسبة ضريبة الدخل مكتوبة يبقى ضريبة دخل، وإلا زكاة
function TaxZakat({ d, taxRate }) {
  const [method, setMethod] = useState(taxRate ? "tax" : "zakat");
  const [rate, setRate] = useState({ zakat: "2.5", tax: taxRate || "22.5" });
  const [adj, setAdj] = useState("");
  const assets = d.balance.assets.rows, liabs = d.balance.liabilities.rows;
  const [skipA, setSkipA] = useState(() => new Set(assets.filter((a) => FIXED.test(a.name)).map((a) => a.id)));
  const [skipL, setSkipL] = useState(() => new Set());
  const toggle = (set, fn, id) => { const n = new Set(set); n.has(id) ? n.delete(id) : n.add(id); fn(n); };
  const profit = d.pnl.profit, extra = Math.round((parseFloat(adj) || 0) * 100);
  const zakAssets = assets.filter((a) => !skipA.has(a.id)).reduce((s, a) => s + a.amount, 0);
  const zakLiabs = liabs.filter((l) => !skipL.has(l.id)).reduce((s, l) => s + l.amount, 0);
  const netAssets = zakAssets - zakLiabs;
  const adjProfit = profit + extra;
  const base = method === "zakat" ? Math.max(netAssets, adjProfit, 0) : Math.max(adjProfit, 0);
  const r = parseFloat(rate[method]) || 0, due = Math.round(base * r / 100);
  return (
    <>
      <div className="no-print mb-5 grid gap-3 sm:grid-cols-3">
        <Field label="طريقة الحساب">
          <select value={method} onChange={(e) => setMethod(e.target.value)} className="h-10 w-full min-w-0 rounded-lg border border-slate-300 px-3 text-sm">
            <option value="zakat">الزكاة (السعودية): على الوعاء الزكوي</option>
            <option value="tax">ضريبة الدخل (مصر وغيرها): على صافي الربح</option>
          </select>
        </Field>
        <Field label="النسبة %"><Input dir="ltr" type="number" step="0.0001" value={rate[method]} onChange={(e) => setRate({ ...rate, [method]: e.target.value })} /></Field>
        <Field label="تعديلات على الربح (مصروفات غير مقبولة +)"><Input dir="ltr" type="number" step="0.01" value={adj} onChange={(e) => setAdj(e.target.value)} placeholder="0" /></Field>
        <p className="text-xs text-slate-500 sm:col-span-3">{method === "zakat" ? "الزكاة 2.5% للسنة الهجرية، و 2.5775% لو السنة المالية ميلادية. الوعاء = الأصول الزكوية - الالتزامات، وميقلش عن صافي الربح المعدّل." : "ضريبة الدخل على الشركات: مصر 22.5%، وإسبانيا 25% (23% للشركات الصغيرة) من صافي الربح الخاضع للضريبة."}</p>
      </div>
      <Sheet>
        <Row head label={method === "zakat" ? "حساب الوعاء الزكوي" : "حساب الربح الخاضع للضريبة"} />
        <Row label="صافي الربح في الفترة (من قائمة الدخل)" value={profit} indent />
        {extra !== 0 && <Row label="تعديلات" value={extra} indent />}
        <Row strong label="صافي الربح المعدّل" value={adjProfit} />
        {method === "zakat" && (
          <>
            <Row head label="الأصول الزكوية (شيل علامة الأصل الثابت أو اللي مش خاضع)" />
            {assets.map((a) => (
              <tr key={a.id} className={skipA.has(a.id) ? "text-slate-400 line-through" : ""}>
                <td className={cls(cell, "ps-8")}><label className="flex items-center gap-2"><input type="checkbox" className="no-print accent-royal-600" checked={!skipA.has(a.id)} onChange={() => toggle(skipA, setSkipA, a.id)} />{a.code} - {a.name}</label></td>
                <td dir="ltr" className={num}>{money(skipA.has(a.id) ? 0 : a.amount)}</td>
              </tr>
            ))}
            <Row strong label="إجمالي الأصول الزكوية" value={zakAssets} />
            <Row head label="يُخصم: الالتزامات" />
            {liabs.map((l) => (
              <tr key={l.id} className={skipL.has(l.id) ? "text-slate-400 line-through" : ""}>
                <td className={cls(cell, "ps-8")}><label className="flex items-center gap-2"><input type="checkbox" className="no-print accent-royal-600" checked={!skipL.has(l.id)} onChange={() => toggle(skipL, setSkipL, l.id)} />{l.code} - {l.name}</label></td>
                <td dir="ltr" className={num}>{money(skipL.has(l.id) ? 0 : l.amount)}</td>
              </tr>
            ))}
            <Row strong label="صافي الأصول الزكوية" value={netAssets} />
          </>
        )}
        <Row strong label={method === "zakat" ? "الوعاء الزكوي (الأكبر بين صافي الأصول وصافي الربح المعدّل)" : "الربح الخاضع للضريبة"} value={base} />
        <Row label={`النسبة ${r}%`} indent />
        <tr className="bg-royal-50 text-base font-extrabold"><td className={cell}>{method === "zakat" ? "الزكاة المستحقة" : "ضريبة الدخل المستحقة"}</td><td dir="ltr" className={cls(num, "text-flag")}>{money(due)}</td></tr>
      </Sheet>
      <p className="mt-3 text-xs text-slate-400">ده تقدير مبني على أرصدة البرنامج عشان تعرف التزامك مقدمًا. الإقرار الرسمي بيتعمل بمراجعة محاسب قانوني أو مستشار زكاة وضريبة.</p>
    </>
  );
}

function Forecast() {
  const { data: f } = api.useGetForecastQuery();
  if (!f) return <Loading />;
  return (
    <>
      {f.low && <p className="mb-4 rounded-xl bg-flag-50 p-3 text-sm font-bold text-flag">⚠ الرصيد المتوقع هينزل تحت الصفر في الفترة {f.low.label}. حضّر تمويل أو سرّع التحصيل.</p>}
      <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
        <thead><tr className="whitespace-nowrap text-slate-500"><th className={cls(cell, "text-start")}>الفترة</th><th className={num}>تحصيلات متوقعة</th><th className={num}>مدفوعات متوقعة</th><th className={num}>الصافي</th><th className={num}>الرصيد المتوقع</th></tr></thead>
        <tbody>
          <tr className="bg-slate-50 font-bold"><td className={cell}>النقدية الحالية في الخزن والبنوك</td><td className={num} /><td className={num} /><td className={num} /><td dir="ltr" className={num}>{money(f.start)}</td></tr>
          {f.buckets.map((b) => (
            <tr key={b.label}><td className={cls(cell, "whitespace-nowrap")}>{b.label}</td>
              <td dir="ltr" className={cls(num, "text-emerald-600")}>{b.inflow ? money(b.inflow) : "-"}</td>
              <td dir="ltr" className={cls(num, "text-flag")}>{b.outflow ? money(b.outflow) : "-"}</td>
              <td dir="ltr" className={num}>{money(b.net)}</td>
              <td dir="ltr" className={cls(num, "font-bold", b.balance < 0 && "text-flag")}>{money(b.balance)}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-slate-400">محسوب من فواتير العملاء والموردين المفتوحة حسب تاريخ استحقاقها، والرواتب المرحّلة اللي لسه ما اتصرفتش، والقيود المتكررة اللي بتطلع من الخزنة. سطر "متأخر" فيه كل اللي ميعاده فات ولسه ما اتحصلش.</p>
    </>
  );
}

const TITLES = {
  trial: "ميزان المراجعة", pnl: "قائمة الدخل", balance: "الميزانية العمومية", cashflow: "قائمة التدفقات النقدية",
  equity: "قائمة التغير في حقوق الملكية", agedSale: "أعمار ديون العملاء", agedPurchase: "أعمار ديون الموردين",
  vat: "إقرار ضريبة القيمة المضافة", zakat: "ضريبة الدخل / الزكاة", profit: "تحليل الربحية", ratios: "المؤشرات المالية", forecast: "توقع السيولة",
};
const AS_OF = ["trial", "balance", "agedSale", "agedPurchase"];

export default function ReportsPage() {
  const year = today().slice(0, 4);
  const [r, setR] = useState({ from: `${year}-01-01`, to: today() });
  const [tab, setTab] = useState("trial");
  const { data: d, isFetching, isError } = api.useGetReportsQuery(r);
  const { data: settings } = api.useGetSettingsQuery();
  const period = tab === "forecast" ? "من النهارده ولمدة 8 أسابيع" : AS_OF.includes(tab) ? `حتى ${r.to || "اليوم"}` : `من ${r.from || "البداية"} إلى ${r.to || "اليوم"}`;
  const c = d?.cashflow, b = d?.balance;

  return (
    <>
      <div className="no-print flex flex-wrap items-end gap-3">
        <Tabs value={tab} onChange={setTab} tabs={Object.entries(TITLES)} />
        <span className="flex-1" />
        <Field label="الفترة">
          <select className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
            value={presets().some(([v]) => v === `${r.from}|${r.to}`) ? `${r.from}|${r.to}` : ""}
            onChange={(e) => { if (e.target.value) { const [from, to] = e.target.value.split("|"); setR({ from, to }); } }}>
            {presets().map(([v, l]) => <option key={l} value={v}>{l}</option>)}
          </select>
        </Field>
        <Field label="من"><Input type="date" value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} /></Field>
        <Field label="إلى"><Input type="date" value={r.to} onChange={(e) => setR({ ...r, to: e.target.value })} /></Field>
      </div>

      <Card exportTitle={TITLES[tab]} exportSubtitle={`${period} · المبالغ بـ ${settings?.currency || ""}`}>
        <div data-export-skip className="mb-5 text-center">
          <p className="text-sm text-slate-500">{settings?.company}</p>
          <h2 className="text-xl font-extrabold text-navy-900">{TITLES[tab]}</h2>
          <p className="text-sm text-slate-500">{period} · المبالغ بـ {settings?.currency}</p>
        </div>
        {isError ? <Empty text="تعذّر تحميل التقرير. اتأكد إن سيرفر الـ Backend شغال." /> : !d ? <Loading /> : (
          <div className={cls("mx-auto overflow-x-auto transition-opacity", ["equity", "agedSale", "agedPurchase"].includes(tab) ? "max-w-5xl" : "max-w-3xl", isFetching && "opacity-50")}>
            {tab === "trial" && (
              <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
                <thead><tr className="text-slate-500"><th className={cls(cell, "text-start")}>الكود</th><th className={cls(cell, "text-start")}>الحساب</th><th className={num}>مدين</th><th className={num}>دائن</th></tr></thead>
                <tbody>
                  {d.trial.rows.map((x) => (
                    <tr key={x.id}><td className={cell}>{x.code}</td><td className={cell}>{x.name}</td>
                      <td dir="ltr" className={num}>{x.debit ? money(x.debit) : ""}</td><td dir="ltr" className={num}>{x.credit ? money(x.credit) : ""}</td></tr>
                  ))}
                  <tr className="bg-slate-50 font-bold">
                    <td colSpan={2} className={cell}>الإجمالي <span className={d.trial.debit === d.trial.credit ? "text-emerald-600" : "text-flag"}>{d.trial.debit === d.trial.credit ? "(متوازن ✓)" : "(غير متوازن!)"}</span></td>
                    <td dir="ltr" className={num}>{money(d.trial.debit)}</td><td dir="ltr" className={num}>{money(d.trial.credit)}</td>
                  </tr>
                </tbody>
              </table>
            )}
            {tab === "pnl" && (
              <Sheet>
                <Section title="الإيرادات" s={d.pnl.revenue} />
                <Section title="المصروفات" s={d.pnl.expenses} />
                <Row strong label={d.pnl.profit >= 0 ? "صافي الربح" : "صافي الخسارة"} value={d.pnl.profit} tone={d.pnl.profit >= 0 ? "text-emerald-600" : "text-flag"} />
              </Sheet>
            )}
            {tab === "balance" && (
              <Sheet>
                <Section title="الأصول" s={b.assets} />
                <Section title="الالتزامات" s={b.liabilities} />
                <Section title="حقوق الملكية" s={b.equity} />
                <Row indent label="الأرباح المحتجزة حتى التاريخ" value={b.profit} />
                <Row strong label={`إجمالي الالتزامات وحقوق الملكية ${b.assets.total === b.totalLE ? "(يساوي الأصول ✓)" : "(لا يساوي الأصول!)"}`}
                  value={b.totalLE} tone={b.assets.total === b.totalLE ? "text-emerald-600" : "text-flag"} />
              </Sheet>
            )}
            {tab === "cashflow" && (
              <>
                <Sheet>
                  <Row strong label="النقدية وما في حكمها أول الفترة" value={c.opening} />
                  <Row head label="التدفقات النقدية من الأنشطة التشغيلية" />
                  <Row indent label="مقبوضات من العملاء" value={c.customers} />
                  <Row indent label="مدفوعات للموردين" value={c.suppliers} />
                  <Row indent label="مدفوعات مصروفات تشغيلية" value={c.expenses} />
                  <Row indent label="مقبوضات تشغيلية أخرى" value={c.otherIn} />
                  <Row indent label="مدفوعات تشغيلية أخرى" value={c.otherOut} />
                  <Row strong label="صافي التدفق من الأنشطة التشغيلية" value={c.operating} />
                  <Row head label="التدفقات النقدية من الأنشطة الاستثمارية" />
                  <Row indent label="مقبوضات (بيع أصول واستثمارات)" value={c.investIn} />
                  <Row indent label="مدفوعات (شراء أصول واستثمارات)" value={c.investOut} />
                  <Row strong label="صافي التدفق من الأنشطة الاستثمارية" value={c.investing} />
                  <Row head label="التدفقات النقدية من الأنشطة التمويلية" />
                  <Row indent label="مقبوضات (رأس مال وقروض)" value={c.finIn} />
                  <Row indent label="مدفوعات (مسحوبات وسداد قروض)" value={c.finOut} />
                  <Row strong label="صافي التدفق من الأنشطة التمويلية" value={c.financing} />
                  <Row strong label="صافي الزيادة (النقص) في النقدية" value={c.net} tone={c.net >= 0 ? "text-emerald-600" : "text-flag"} />
                  <Row strong label="النقدية وما في حكمها آخر الفترة" value={c.closing} tone="text-royal-700" />
                </Sheet>
                <p className="mt-3 text-xs text-slate-400">بالطريقة المباشرة. تصنيف كل حركة بييجي من الحساب المقابل للنقدية، وتقدر تحدد تصنيف أي حساب (تشغيلي / استثماري / تمويلي) وقت إنشائه من شجرة الحسابات.</p>
              </>
            )}
            {tab === "equity" && (
              <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
                <thead><tr className="whitespace-nowrap text-slate-500">
                  <th className={cls(cell, "text-start")}>البيان</th>{d.equity.columns.map((n) => <th key={n} className={num}>{n}</th>)}<th className={num}>إجمالي حقوق الملكية</th>
                </tr></thead>
                <tbody>
                  {d.equity.rows.map((row, i) => {
                    const edge = i === 0 || i === d.equity.rows.length - 1;
                    return (
                      <tr key={row.label} className={cls(edge && "bg-slate-50 font-bold")}>
                        <td className={cell}>{row.label}</td>
                        {row.values.map((v, j) => <td key={j} dir="ltr" className={num}>{v || edge ? money(v) : "-"}</td>)}
                        <td dir="ltr" className={cls(num, "font-bold")}>{money(row.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            {tab === "vat" && (
              <>
                <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
                  <thead><tr className="text-slate-500"><th className={cls(cell, "text-start")}>البيان</th><th className={num}>المبلغ (قبل الضريبة)</th><th className={num}>الضريبة</th></tr></thead>
                  <tbody>
                    <tr className="bg-royal-50 font-bold text-royal-700"><td className={cell} colSpan={3}>المبيعات (ضريبة المخرجات)</td></tr>
                    <tr><td className={cell}>مبيعات خاضعة للضريبة ({d.vat.sales.n} فاتورة)</td><td dir="ltr" className={num}>{money(d.vat.sales.base)}</td><td dir="ltr" className={num}>{money(d.vat.sales.vat)}</td></tr>
                    <tr><td className={cell}>مرتجعات مبيعات ({d.vat.salesReturns.n})</td><td dir="ltr" className={num}>{money(-d.vat.salesReturns.base)}</td><td dir="ltr" className={num}>{money(-d.vat.salesReturns.vat)}</td></tr>
                    <tr><td className={cell}>مبيعات غير خاضعة / صفرية</td><td dir="ltr" className={num}>{money(d.vat.salesZero.base)}</td><td dir="ltr" className={num}>{money(0)}</td></tr>
                    <tr className="bg-slate-50 font-bold"><td className={cell}>إجمالي ضريبة المخرجات</td><td className={num} /><td dir="ltr" className={num}>{money(d.vat.outVat)}</td></tr>
                    <tr className="bg-royal-50 font-bold text-royal-700"><td className={cell} colSpan={3}>المشتريات (ضريبة المدخلات)</td></tr>
                    <tr><td className={cell}>مشتريات خاضعة للضريبة ({d.vat.purchases.n} فاتورة)</td><td dir="ltr" className={num}>{money(d.vat.purchases.base)}</td><td dir="ltr" className={num}>{money(d.vat.purchases.vat)}</td></tr>
                    <tr><td className={cell}>مرتجعات مشتريات ({d.vat.purchaseReturns.n})</td><td dir="ltr" className={num}>{money(-d.vat.purchaseReturns.base)}</td><td dir="ltr" className={num}>{money(-d.vat.purchaseReturns.vat)}</td></tr>
                    <tr><td className={cell}>مشتريات غير خاضعة / صفرية</td><td dir="ltr" className={num}>{money(d.vat.purchasesZero.base)}</td><td dir="ltr" className={num}>{money(0)}</td></tr>
                    <tr className="bg-slate-50 font-bold"><td className={cell}>إجمالي ضريبة المدخلات</td><td className={num} /><td dir="ltr" className={num}>{money(d.vat.inVat)}</td></tr>
                    <tr className="font-extrabold"><td className={cell}>{d.vat.net >= 0 ? "صافي الضريبة المستحقة للسداد" : "صافي الضريبة المستردة (رصيد لصالح الشركة)"}</td><td className={num} />
                      <td dir="ltr" className={cls(num, d.vat.net >= 0 ? "text-flag" : "text-emerald-600")}>{money(Math.abs(d.vat.net))}</td></tr>
                  </tbody>
                </table>
                <p className="mt-3 text-xs text-slate-400">محسوب من فواتير ومرتجعات الفترة. ضريبة المصروفات العامة (لو فيه) سجّلها بقيد يومية على حساب ضريبة المدخلات.</p>
              </>
            )}
            {tab === "forecast" && <Forecast />}
            {tab === "profit" && <Profit p={d.profit} />}
            {tab === "ratios" && <Ratios x={d.ratios} />}
            {tab === "zakat" && <TaxZakat key={`${r.from}${r.to}`} d={d} taxRate={settings?.income_tax_rate} />}
            {tab === "agedSale" && <Aged a={d.agedSale} party="العميل" />}
            {tab === "agedPurchase" && <Aged a={d.agedPurchase} party="المورد" />}
            {(tab === "agedSale" || tab === "agedPurchase") && (
              <p className="mt-3 text-xs text-slate-400">العمر محسوب من تاريخ الفاتورة. تقرير المديونية لكل مندوب موجود في شاشة المندوبين.</p>
            )}
          </div>
        )}
      </Card>
    </>
  );
}
