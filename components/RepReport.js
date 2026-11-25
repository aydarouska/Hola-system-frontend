"use client";
import { useRef } from "react";
import { api } from "@/store/store";
import { Button, Card, DataTable, Empty, ExportButtons, Loading } from "@/components/ui";
import { cls, money } from "@/lib/format";

// تقرير مديونية مندوب: بيستخدمه المدير من شاشة المندوبين، والمندوب نفسه من "تقريري"
const monthLabel = (m) => `${m.slice(5)}/${m.slice(0, 4)}`;
const num = "px-3 py-2.5 text-left tabular-nums";

export function LimitBar({ rep }) {
  if (!rep.credit_limit) return <span className="text-xs text-slate-400">بدون حد</span>;
  const over = rep.usage >= 100, warn = rep.usage >= 80;
  return (
    <div className="min-w-32">
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={cls("h-full rounded-full", over ? "bg-flag" : warn ? "bg-amber-500" : "bg-royal-600")} style={{ width: `${Math.min(100, rep.usage)}%` }} />
      </div>
      <p className={cls("mt-1 text-xs font-semibold", over ? "text-flag" : "text-slate-500")}>{rep.usage}% من الحد</p>
    </div>
  );
}

export default function RepReport({ id, onBack }) {
  const { data: d } = api.useGetRepReportQuery(id);
  const box = useRef(null);
  const { data: settings } = api.useGetSettingsQuery();
  if (!d || d.rep.id !== id) return <Loading />;
  const { rep } = d, sales = rep.type === "sales";
  const party = sales ? "الشركة / العميل" : "الشركة / المورد", settled = sales ? "المحصّل" : "المسدَّد";
  const sum = (k) => d.byContact.reduce((s, c) => s + c[k], 0);

  return (
    <>
      <div className="no-print flex flex-wrap gap-2">
        {onBack && <Button variant="outline" onClick={onBack}>رجوع لقائمة المندوبين</Button>}
        <span className="flex-1" />
        <ExportButtons target={box} title={`تقرير مديونية مندوب ${sales ? "المبيعات" : "المشتريات"}: ${rep.name}`} subtitle="حتى تاريخ اليوم" />
      </div>

      <div ref={box} className="grid gap-5">
      <Card>
        <table className="hidden">{/* ملخص للإكسل */}<tbody>
          <tr><th>البيان</th><th>المبلغ</th></tr>
          {[[sales ? "إجمالي البضاعة المسحوبة" : "إجمالي المشتريات", rep.invoiced], [settled, rep.paid], ["المديونية الحالية", rep.balance], ["حد المديونية", rep.credit_limit], ["المتاح من الحد", rep.available]]
            .map(([l, v]) => <tr key={l}><td>{l}</td><td>{money(v || 0)}</td></tr>)}
        </tbody></table>
        <div data-export-skip className="text-center">
          <p className="text-sm text-slate-500">{settings?.company}</p>
          <h2 className="text-xl font-extrabold text-navy-900">تقرير مديونية مندوب {sales ? "المبيعات" : "المشتريات"}: {rep.name}</h2>
          <p className="text-sm text-slate-500">حتى تاريخ اليوم · المبالغ بـ {settings?.currency}</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-center text-sm lg:grid-cols-5">
          {[[sales ? "إجمالي البضاعة المسحوبة" : "إجمالي المشتريات", rep.invoiced, "bg-slate-50"], [settled, rep.paid, "bg-emerald-50 text-emerald-700"],
            ["المديونية الحالية", rep.balance, rep.balance ? "bg-flag-50 text-flag" : "bg-slate-50"],
            ["حد المديونية", rep.credit_limit, "bg-royal-50 text-royal-700"], ["المتاح من الحد", rep.available, "bg-slate-50"]].map(([l, v, c]) => (
            <div key={l} className={cls("rounded-xl px-3 py-3", c)}>
              <p className="text-xs opacity-70">{l}</p>
              <p dir="ltr" className="text-lg font-extrabold tabular-nums">{v === null || (l === "حد المديونية" && !v) ? "بدون حد" : money(v)}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card title="المديونية على كل شركة حسب شهر الفاتورة">
        {d.byContact.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100">
              <thead><tr className="whitespace-nowrap text-slate-500">
                <th className="px-3 py-2.5 text-start">{party}</th><th className={num}>إجمالي الفواتير</th><th className={num}>{settled}</th>
                {d.months.map((m) => <th key={m} className={num}>دين شهر {monthLabel(m)}</th>)}
                <th className={num}>إجمالي المديونية</th>
              </tr></thead>
              <tbody>
                {d.byContact.map((c) => (
                  <tr key={c.id}>
                    <td className="px-3 py-2.5 font-semibold">{c.contact}</td>
                    <td dir="ltr" className={num}>{money(c.invoiced)}</td><td dir="ltr" className={num}>{money(c.paid)}</td>
                    {d.months.map((m) => <td key={m} dir="ltr" className={num}>{c.byMonth[m] ? money(c.byMonth[m]) : "-"}</td>)}
                    <td dir="ltr" className={cls(num, "font-bold", c.balance && "text-flag")}>{money(c.balance)}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-bold">
                  <td className="px-3 py-2.5">الإجمالي</td>
                  <td dir="ltr" className={num}>{money(sum("invoiced"))}</td><td dir="ltr" className={num}>{money(sum("paid"))}</td>
                  {d.months.map((m) => <td key={m} dir="ltr" className={num}>{money(d.monthTotals[m])}</td>)}
                  <td dir="ltr" className={cls(num, "text-flag")}>{money(sum("balance"))}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : <Empty text="لا توجد فواتير مسجلة على المندوب ده" />}
        <p className="mt-3 text-xs text-slate-400">كل عمود شهر بيعرض الباقي غير المدفوع من فواتير الشهر ده، فتعرف كل دين عمره قد إيه.</p>
      </Card>

      <Card title="حركة المديونية شهر بشهر">
        <DataTable rows={d.roll} empty="لا توجد حركة" columns={[
          { key: "month", label: "الشهر", render: (x) => <b>{monthLabel(x.month)}</b> },
          { key: "opening", label: "مرحّل من الشهر السابق", num: true, render: (x) => money(x.opening) },
          { key: "invoiced", label: "فواتير الشهر", num: true, render: (x) => money(x.invoiced) },
          { key: "collected", label: `${settled} في الشهر`, num: true, render: (x) => money(x.collected) },
          { key: "closing", label: "مديونية آخر الشهر (تترحّل)", num: true, render: (x) => <b className={x.closing ? "text-flag" : ""}>{money(x.closing)}</b> },
        ]} />
      </Card>

      <Card title="فواتير المندوب">
        <DataTable rows={d.invoices} empty="لا توجد فواتير" columns={[
          { key: "id", label: "#" }, { key: "date", label: "التاريخ" }, { key: "contact", label: party },
          { key: "total", label: "الإجمالي", num: true, render: (i) => money(i.total) },
          { key: "paid", label: settled, num: true, render: (i) => money(i.paid) },
          { key: "rest", label: "الباقي", num: true, render: (i) => <b>{money(i.rest)}</b> },
        ]} />
      </Card>
      </div>
    </>
  );
}
