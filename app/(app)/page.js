"use client";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Banknote, HandCoins, Landmark, NotebookPen, Package, Plus, TrendingDown, TrendingUp, TriangleAlert } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Card, DataTable, Empty, Loading, useCurrency } from "@/components/ui";
import { cls, money } from "@/lib/format";

const PIE = ["#1d4ed8", "#0b1f3f", "#3b6cf0", "#d92d3a", "#7aa2ff", "#64748b", "#f08a93", "#0e7490"];
const num = (v) => Number(v).toLocaleString("en-US");

function Stat({ label, value, icon: Icon, tone = "blue", suffix }) {
  const tones = { blue: "bg-royal-50 text-royal-600", green: "bg-emerald-50 text-emerald-600", red: "bg-flag-50 text-flag", navy: "bg-navy-900 text-white" };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{label}</p>
        <span className={cls("grid h-9 w-9 place-items-center rounded-xl", tones[tone])}><Icon size={18} /></span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tabular-nums text-navy-900" dir="ltr" style={{ textAlign: "right" }}>
        {value} <span className="text-xs font-semibold text-slate-400">{suffix}</span>
      </p>
    </div>
  );
}

export default function Dashboard() {
  const { data: d, isError } = api.useGetDashboardQuery();
  const cur = useCurrency();
  if (isError) return <Empty text="تعذّر تحميل البيانات. اتأكد إن سيرفر الـ Backend شغال على المنفذ 4000." />;
  if (!d) return <Loading />;

  const monthly = d.monthly.map((m) => ({ month: m.month, الإيرادات: m.revenue / 100, المصروفات: m.expenses / 100 }));
  const pie = d.expenseByAccount.map((x) => ({ name: x.name, value: x.amount / 100 }));
  const alerts = [
    ...(d.drafts ? [{ text: `${d.drafts} قيد مسودة في انتظار الترحيل`, href: "/entries" }] : []),
    ...d.lowStock.map((p) => ({ text: `مخزون منخفض: ${p.name} (المتاح ${p.qty})`, href: "/inventory" })),
    ...d.reps.filter((r) => r.usage !== null && r.usage >= 90).map((r) => ({ text: `المندوب ${r.name} وصل ${r.usage}% من حد المديونية`, href: "/reps" })),
    ...d.overdue.map((i) => ({ text: `فاتورة ${i.kind === "sale" ? "مبيعات" : "مشتريات"} رقم ${i.number ?? i.id} (${i.contact}) متأخرة أكثر من 30 يوم: ${money(i.rest)}`, href: i.kind === "sale" ? "/sales" : "/purchases" })),
  ];

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {[["/sales", "فاتورة مبيعات"], ["/purchases", "فاتورة مشتريات"], ["/expenses", "مصروف"], ["/entries", "قيد يومية"]].map(([href, label]) => (
          <Link key={href} href={href} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-royal-700 shadow-sm transition hover:border-royal-500 hover:bg-royal-50">
            <Plus size={15} /> {label}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="إجمالي الإيرادات" value={money(d.revenue)} suffix={cur} icon={TrendingUp} tone="green" />
        <Stat label="إجمالي المصروفات" value={money(d.expenses)} suffix={cur} icon={TrendingDown} tone="red" />
        <Stat label={d.profit >= 0 ? "صافي الربح" : "صافي الخسارة"} value={money(d.profit)} suffix={cur} icon={Banknote} tone={d.profit >= 0 ? "navy" : "red"} />
        <Stat label="النقدية والبنوك" value={money(d.cash)} suffix={cur} icon={Landmark} />
        <Stat label="مستحق من العملاء" value={money(d.receivables)} suffix={cur} icon={HandCoins} />
        <Stat label="مستحق للموردين" value={money(d.payables)} suffix={cur} icon={HandCoins} tone="red" />
        <Stat label="قيود مسودة" value={d.drafts} icon={NotebookPen} />
        <Stat label="أصناف منخفضة المخزون" value={d.lowStock.length} icon={Package} tone={d.lowStock.length ? "red" : "blue"} />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card title="الإيرادات والمصروفات شهريًا" className="xl:col-span-2">
          {monthly.length ? (
            <div dir="ltr" className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={num} width={70} />
                  <Tooltip formatter={num} cursor={{ fill: "#eef4ff" }} />
                  <Legend />
                  <Bar dataKey="الإيرادات" fill="#1d4ed8" radius={[6, 6, 0, 0]} maxBarSize={46} />
                  <Bar dataKey="المصروفات" fill="#d92d3a" radius={[6, 6, 0, 0]} maxBarSize={46} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty text="لا توجد قيود مرحّلة بعد" />}
        </Card>
        <Card title="توزيع المصروفات">
          {pie.length ? (
            <>
            <div dir="ltr" className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {pie.map((_, i) => <Cell key={i} fill={PIE[i % PIE.length]} />)}
                  </Pie>
                  <Tooltip formatter={num} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            {/* أسماء البنود برّه الرسمة، عشان مهما كترت أو طولت ما تركبش عليها */}
            <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5 text-sm text-slate-600">
              {pie.map((x, i) => (
                <li key={i} className="flex items-center gap-1.5">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: PIE[i % PIE.length] }} />
                  <span>{x.name}</span>
                </li>
              ))}
            </ul>
            </>
          ) : <Empty text="لا توجد مصروفات" />}
        </Card>
      </div>

      {d.reps.length > 0 && (
        <Card title="مديونيات المندوبين وحدودها" actions={<Link href="/reps" className="text-sm font-semibold text-royal-600 hover:underline">إدارة المندوبين</Link>}>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {d.reps.map((r) => {
              const over = r.usage !== null && r.usage >= 100, warn = r.usage !== null && r.usage >= 80;
              return (
                <div key={r.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <b className="text-navy-900">{r.name}</b>
                    <Badge tone={r.type === "sales" ? "blue" : "gray"}>{r.type === "sales" ? "مبيعات" : "مشتريات"}</Badge>
                  </div>
                  <p className="mt-2 text-xl font-extrabold tabular-nums" dir="ltr" style={{ textAlign: "right" }}>{money(r.balance)}</p>
                  {r.credit_limit ? (
                    <>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className={cls("h-full rounded-full", over ? "bg-flag" : warn ? "bg-amber-500" : "bg-royal-600")} style={{ width: `${Math.min(100, r.usage)}%` }} />
                      </div>
                      <p className={cls("mt-1.5 text-xs font-semibold", over ? "text-flag" : "text-slate-500")}>
                        {r.usage}% من الحد <span dir="ltr">{money(r.credit_limit)}</span> · المتاح <span dir="ltr">{money(r.available)}</span>
                      </p>
                    </>
                  ) : <p className="mt-2 text-xs text-slate-400">بدون حد مديونية</p>}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card title="أحدث القيود" className="xl:col-span-2">
          <DataTable rows={d.recent} empty="لا توجد قيود بعد" columns={[
            { key: "id", label: "#" }, { key: "date", label: "التاريخ" }, { key: "memo", label: "البيان" },
            { key: "total", label: "المبلغ", num: true, render: (e) => money(e.total) },
            { key: "status", label: "الحالة", render: (e) => <Badge tone={e.status === "posted" ? "green" : "amber"}>{e.status === "posted" ? "مرحّل" : "مسودة"}</Badge> },
          ]} />
        </Card>
        <Card title="تنبيهات">
          {alerts.length ? (
            <ul className="space-y-2">
              {alerts.map((a, i) => (
                <li key={i}>
                  <Link href={a.href} className="flex items-start gap-2 rounded-xl bg-flag-50 px-3 py-2.5 text-sm font-semibold text-flag hover:brightness-95">
                    <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {a.text}
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Empty text="لا توجد تنبيهات. كله تمام." />}
          <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-sm">
            {d.cashAccounts.map((a) => (
              <div key={a.name} className="flex justify-between"><span className="text-slate-500">{a.name}</span><b dir="ltr" className="tabular-nums">{money(a.balance)}</b></div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
