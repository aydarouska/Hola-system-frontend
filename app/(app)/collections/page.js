"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Card, DataTable, Tabs, useCan , useUrlRecord } from "@/components/ui";
import { InvoiceDetail } from "@/components/InvoicesPage";
import { cls, money, waLink } from "@/lib/format";

export default function CollectionsPage() {
  return <Suspense><Collections /></Suspense>;
}

function Collections() {
  const can = useCan();
  const params = useSearchParams();
  const [kind, setKind] = useState(params.get("kind") === "purchase" || !can("sales.view") ? "purchase" : "sale");
  const [filter, setFilter] = useState("late");
  const [open, setOpen, closeOpen, recHref] = useUrlRecord();
  const { data } = api.useGetCollectionsQuery(kind);
  const { data: st = {} } = api.useGetSettingsQuery();
  const sale = kind === "sale";
  const rows = (data || []).filter((r) => (filter === "late" ? r.late > 0 : filter === "week" ? r.late > -8 : true));
  const sum = (list) => list.reduce((s, r) => s + r.rest, 0);
  const late = (data || []).filter((r) => r.late > 0), soon = (data || []).filter((r) => r.late <= 0 && r.late > -8);
  const msg = (r) => `السلام عليكم ${r.contact}،\nنود تذكيركم بفاتورة رقم ${r.number} بتاريخ ${r.date} ` +
    `والمستحقة ${r.late > 0 ? `منذ ${r.late} يوم (${r.due_date})` : `بتاريخ ${r.due_date}`}.\nالمبلغ المتبقي: ${money(r.rest)} ${st.currency || ""}\n\nمع الشكر،\n${st.company || ""}`;

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[["متأخر", late, "text-flag"], ["مستحق خلال أسبوع", soon, "text-amber-600"], ["إجمالي المفتوح", data || [], "text-navy-900"]].map(([l, list, tone]) => (
          <div key={l} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{l} ({list.length} فاتورة)</p>
            <p dir="ltr" className={cls("mt-1 text-end text-2xl font-extrabold tabular-nums", tone)}>{money(sum(list))}</p>
          </div>
        ))}
      </div>
      <Card title={sale ? "متابعة تحصيل العملاء" : "مستحقات الموردين"} exportTitle={sale ? "متابعة تحصيل العملاء" : "مستحقات الموردين"}>
        <div className="mb-4 flex flex-wrap gap-3">
          {can("sales.view") && can("purchases.view") && <Tabs value={kind} onChange={setKind} tabs={[["sale", "من العملاء"], ["purchase", "للموردين"]]} />}
          <Tabs value={filter} onChange={setFilter} tabs={[["late", "المتأخر"], ["week", "المتأخر + الأسبوع الجاي"], ["all", "كل المفتوح"]]} />
        </div>
        <DataTable rows={rows} onRowClick={(r) => setOpen(r.id)} rowHref={(r) => recHref(r.id)} empty={filter === "late" ? "مفيش فواتير متأخرة ✓" : "مفيش فواتير مفتوحة"} columns={[
          { key: "number", label: "فاتورة" }, { key: "contact", label: sale ? "العميل" : "المورد", render: (r) => <b>{r.contact}</b> },
          { key: "date", label: "التاريخ" }, { key: "due_date", label: "الاستحقاق" },
          { key: "late", label: "الحالة", render: (r) => (r.late > 0 ? <Badge tone={r.late > 60 ? "red" : "amber"}>متأخر {r.late} يوم</Badge> : r.late === 0 ? <Badge tone="amber">مستحق النهارده</Badge> : <Badge tone="blue">باقي {-r.late} يوم</Badge>) },
          ...(sale ? [{ key: "rep", label: "المندوب", render: (r) => r.rep || "" }] : []),
          { key: "rest", label: "المتبقي", num: true, render: (r) => <b className={r.late > 0 ? "text-flag" : ""}>{money(r.rest)}</b> },
          ...(sale ? [{ key: "wa", label: "", render: (r) => (r.phone
            ? <a href={waLink(r.phone, msg(r), st.phone_cc || "966")} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}
                className="no-print inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"><MessageCircle size={14} /> تذكير واتساب</a>
            : <span className="no-print text-xs text-slate-400">مفيش رقم</span>) }] : []),
        ]} />
        <p className="mt-3 text-xs text-slate-400">تاريخ الاستحقاق = تاريخ الفاتورة + مدة السداد للعميل (من بياناته) أو اللي اتكتبت في الفاتورة. دوس على أي فاتورة عشان تفتحها وتسجل التحصيل.</p>
      </Card>
      <InvoiceDetail id={open} onClose={closeOpen} />
    </>
  );
}
