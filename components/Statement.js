"use client";
import { useState } from "react";
import { api } from "@/store/store";
import { Badge, DataTable, Field, Input, Modal } from "@/components/ui";
import { MessageCircle } from "lucide-react";
import { money, waLink } from "@/lib/format";

// كشف حساب عميل أو مورد: فواتير ومدفوعات برصيد متحرك
export default function Statement({ contact, onClose }) {
  const [r, setR] = useState({ from: "", to: "" });
  const { data } = api.useGetStatementQuery({ id: contact?.id, ...r }, { skip: !contact });
  const { data: st = {} } = api.useGetSettingsQuery();
  const customer = contact?.type === "customer";
  const loaded = data && data.contact.id === contact?.id;
  return (
    <Modal open={!!contact} onClose={onClose} wide title={`كشف حساب ${customer ? "العميل" : "المورد"}: ${contact?.name || ""}`}
      exportTitle={`كشف حساب ${customer ? "العميل" : "المورد"}: ${contact?.name || ""}`}
      exportSubtitle={`${r.from ? "من " + r.from : "من البداية"} ${r.to ? "إلى " + r.to : "حتى اليوم"}`}>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="من"><Input type="date" value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} /></Field>
        <Field label="إلى"><Input type="date" value={r.to} onChange={(e) => setR({ ...r, to: e.target.value })} /></Field>
        </div>
      {loaded && <table className="mb-3 text-sm"><tbody><tr><td className="pe-3 text-slate-500">رصيد أول المدة</td><td dir="ltr" className="font-bold">{money(data.opening)}</td></tr></tbody></table>}
      <DataTable rows={loaded ? data.rows : undefined} empty="لا توجد حركات في الفترة دي" columns={[
        { key: "date", label: "التاريخ" },
        { key: "kind", label: "البيان", render: (x) => x.kind === "invoice"
          ? <><Badge tone="blue">{x.note || "فاتورة"}</Badge> رقم {x.ref}</>
          : <><Badge tone={x.note ? "red" : "green"}>{x.note || (customer ? "تحصيل" : "سداد")}</Badge> فاتورة {x.ref}</> },
        { key: "rep", label: "المندوب", render: (x) => x.rep || "" },
        { key: "debit", label: "فواتير", num: true, render: (x) => (x.debit ? money(x.debit) : "") },
        { key: "credit", label: customer ? "تحصيلات" : "مدفوعات", num: true, render: (x) => (x.credit ? money(x.credit) : "") },
        { key: "balance", label: "الرصيد", num: true, render: (x) => <b>{money(x.balance)}</b> },
      ]} />
      {loaded && <table className="mt-4 ms-auto text-base"><tbody><tr className="font-bold"><td className="pe-3 text-navy-900">الرصيد المستحق</td><td dir="ltr" className="text-navy-900">{money(data.closing)}</td></tr></tbody></table>}
      {loaded && contact?.phone && (
        <a target="_blank" rel="noreferrer" className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700"
          href={waLink(contact.phone, `السلام عليكم ${contact.name}،\nكشف حسابكم لدى ${st.company || ""}${r.from ? " من " + r.from : ""}${r.to ? " إلى " + r.to : ""}:\n` +
            `رصيد أول المدة: ${money(data.opening)}\nالرصيد المستحق: ${money(data.closing)} ${st.currency || ""}\n\nلأي استفسار يسعدنا تواصلكم.`, st.phone_cc || "966")}>
          <MessageCircle size={16} /> إرسال ملخص الكشف على واتساب
        </a>
      )}
    </Modal>
  );
}
