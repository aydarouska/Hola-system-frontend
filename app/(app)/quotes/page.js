"use client";
import { useState } from "react";
import { FileCheck2, MessageCircle, Plus, Trash2 } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, Select, useCan, useRun , useUrlRecord } from "@/components/ui";
import { InvoiceDetail } from "@/components/InvoicesPage";
import Attachments from "@/components/Attachments";
import { addDaysISO, money, toCents, today, waLink } from "@/lib/format";

const STATUS = { open: ["مفتوح", "blue"], accepted: ["العميل وافق", "green"], rejected: ["مرفوض", "red"], converted: ["اتحول لفاتورة", "gray"] };

function QuoteForm({ onDone }) {
  const { data: contacts = [] } = api.useGetContactsQuery();
  const { data: inv } = api.useGetProductsQuery();
  const { data: st } = api.useGetSettingsQuery();
  const [add, { isLoading }] = api.useAddQuoteMutation();
  const run = useRun();
  const customers = contacts.filter((c) => c.type === "customer");
  const products = inv?.products || [];
  const vatOn = st?.vat_enabled === "1", rate = vatOn ? Number(st?.vat_rate) || 0 : 0;
  const [head, setHead] = useState({ contact_id: "", date: today(), valid_until: addDaysISO(today(), 15), note: "", vat: true });
  const [lines, setLines] = useState([{ product_id: "", qty: "1", price: "" }]);
  const set = (i, p) => setLines(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));
  const sub = (l) => (parseInt(l.qty) || 0) * toCents(l.price);
  const subtotal = lines.reduce((s, l) => s + sub(l), 0), vat = head.vat ? Math.round(subtotal * rate / 100) : 0;
  const save = async () => {
    const body = { ...head, contact_id: +(head.contact_id || customers[0]?.id),
      lines: lines.filter((l) => l.product_id).map((l) => ({ product_id: +l.product_id, qty: parseInt(l.qty) || 0, price: toCents(l.price) })) };
    if (await run(add(body), "اتحفظ عرض السعر")) onDone();
  };
  if (!inv) return <Loading />;
  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="العميل"><Select value={head.contact_id} onChange={(e) => setHead({ ...head, contact_id: e.target.value })}>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
        <Field label="التاريخ"><Input type="date" value={head.date} onChange={(e) => setHead({ ...head, date: e.target.value })} /></Field>
        <Field label="صالح حتى"><Input type="date" value={head.valid_until} onChange={(e) => setHead({ ...head, valid_until: e.target.value })} /></Field>
      </div>
      <table className="w-full text-sm">
        <thead><tr className="text-slate-500"><th className="pb-2 text-start">الصنف</th><th className="w-24 pb-2 text-start">الكمية</th><th className="w-32 pb-2 text-start">السعر</th><th className="w-28 pb-2 text-left">الإجمالي</th><th className="w-8" /></tr></thead>
        <tbody>{lines.map((l, i) => (
          <tr key={i}>
            <td className="py-1 pe-2"><Select value={l.product_id} onChange={(e) => { const p = products.find((x) => x.id === +e.target.value); set(i, { product_id: e.target.value, price: p ? String(p.price / 100) : "" }); }}>
              <option value="">اختار صنف...</option>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></td>
            <td className="py-1 pe-2"><Input dir="ltr" type="number" min="1" value={l.qty} onChange={(e) => set(i, { qty: e.target.value })} /></td>
            <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" value={l.price} onChange={(e) => set(i, { price: e.target.value })} /></td>
            <td dir="ltr" className="text-left font-semibold tabular-nums">{money(sub(l))}</td>
            <td>{lines.length > 1 && <button onClick={() => setLines(lines.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-flag cursor-pointer"><Trash2 size={16} /></button>}</td>
          </tr>
        ))}</tbody>
      </table>
      {vatOn && <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={head.vat} onChange={(e) => setHead({ ...head, vat: e.target.checked })} className="h-4 w-4 accent-royal-600" /> شامل ضريبة القيمة المضافة {rate}% (الضريبة {money(vat)})</label>}
      <Field label="ملاحظات / شروط العرض"><Input value={head.note} onChange={(e) => setHead({ ...head, note: e.target.value })} placeholder="مدة التوريد، طريقة الدفع..." /></Field>
      <div className="flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 font-bold text-white"><span>إجمالي العرض</span><span dir="ltr" className="text-lg tabular-nums">{money(subtotal + vat)}</span></div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setLines([...lines, { product_id: "", qty: "1", price: "" }])}><Plus size={16} /> صنف</Button>
        <span className="flex-1" /><Button disabled={!subtotal || isLoading} onClick={save}>حفظ عرض السعر</Button>
      </div>
    </div>
  );
}

function QuoteView({ id, onClose, onInvoice }) {
  const can = useCan();
  const { data: q } = api.useGetQuoteQuery(id, { skip: !id });
  const { data: st = {} } = api.useGetSettingsQuery();
  const [setStatus] = api.useSetQuoteStatusMutation();
  const [convert, c] = api.useConvertQuoteMutation();
  const run = useRun();
  const ok = q && q.id === id;
  const title = ok ? `عرض سعر رقم ${q.number}` : "عرض سعر";
  const taxed = ok && q.vat > 0;
  const expired = ok && q.valid_until && q.valid_until < today() && q.status === "open";
  const doConvert = async () => { const r = await run(convert({ id }), "اتحول العرض لفاتورة مبيعات"); if (r?.id) { onClose(); onInvoice(r.id); } };
  return (
    <Modal open={!!id} onClose={onClose} wide title={title} exportTitle={ok ? title : null}>
      {!ok ? <Loading /> : (
        <div className="grid gap-4">
          <table className="text-sm [&_td]:py-1 [&_td]:pe-4"><tbody>
            <tr><td className="font-bold text-slate-500">العميل</td><td className="font-bold">{q.contact}</td></tr>
            <tr><td className="font-bold text-slate-500">التاريخ</td><td>{q.date}</td></tr>
            {q.valid_until && <tr><td className="font-bold text-slate-500">صالح حتى</td><td>{q.valid_until} {expired && <Badge tone="red">انتهت صلاحيته</Badge>}</td></tr>}
            <tr className="no-print"><td className="font-bold text-slate-500">الحالة</td><td><Badge tone={STATUS[q.status][1]}>{STATUS[q.status][0]}</Badge> {q.invoice_number && `فاتورة رقم ${q.invoice_number}`}</td></tr>
          </tbody></table>
          <DataTable rows={q.lines} columns={[{ key: "sku", label: "الكود" }, { key: "name", label: "الصنف" }, { key: "qty", label: "الكمية", num: true },
            { key: "price", label: "السعر", num: true, render: (l) => money(l.price) }, { key: "t", label: "الإجمالي", num: true, render: (l) => <b>{money(l.qty * l.price)}</b> }]} />
          <table className="ms-auto w-full max-w-sm text-sm [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2"><tbody>
            {taxed && <tr><td>الإجمالي قبل الضريبة</td><td dir="ltr">{money(q.subtotal)}</td></tr>}
            {taxed && <tr><td>ضريبة القيمة المضافة {Number(q.vat_rate)}%</td><td dir="ltr">{money(q.vat)}</td></tr>}
            <tr className="bg-royal-50 font-extrabold"><td>الإجمالي</td><td dir="ltr">{money(q.total)}</td></tr>
          </tbody></table>
          {q.note && <p className="rounded-xl bg-slate-50 p-3 text-sm"><b>ملاحظات:</b> {q.note}</p>}
          <Attachments refType="quote" refId={q.id} canAdd={can("sales.create")} />
          <div className="no-print flex flex-wrap gap-2">
            {q.contact_phone && <a target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700"
              href={waLink(q.contact_phone, `السلام عليكم ${q.contact}،\nعرض سعر رقم ${q.number} بتاريخ ${q.date}\n` + q.lines.map((l) => `- ${l.name}: ${l.qty} × ${money(l.price)}`).join("\n") +
                `\nالإجمالي: ${money(q.total)} ${st.currency || ""}${q.valid_until ? `\nالعرض صالح حتى ${q.valid_until}` : ""}\n\n${st.company || ""}`, st.phone_cc || "966")}><MessageCircle size={16} /> إرسال على واتساب</a>}
            {can("sales.create") && q.status !== "converted" && (
              <>
                <Button onClick={doConvert} disabled={c.isLoading}><FileCheck2 size={16} /> تحويل لفاتورة مبيعات</Button>
                {q.status !== "accepted" && <Button variant="outline" onClick={() => run(setStatus({ id, status: "accepted" }), "اتسجل إن العميل وافق")}>العميل وافق</Button>}
                {q.status !== "rejected" && <Button variant="ghost" onClick={() => run(setStatus({ id, status: "rejected" }), "اتسجل إن العرض مرفوض")}>مرفوض</Button>}
              </>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function QuotesPage() {
  const can = useCan();
  const { data } = api.useGetQuotesQuery();
  const [form, setForm] = useState(false);
  const [view, openView, closeView, recHref] = useUrlRecord();
  const [inv, setInv] = useState(null);
  return (
    <>
      <Card title="عروض الأسعار" exportTitle="عروض الأسعار" actions={can("sales.create") && <Button onClick={() => setForm(true)}><Plus size={16} /> عرض سعر جديد</Button>}>
        <DataTable rows={data} onRowClick={(q) => openView(q.id)} rowHref={(q) => recHref(q.id)} empty="لا توجد عروض أسعار لسه" columns={[
          { key: "number", label: "رقم" }, { key: "date", label: "التاريخ" }, { key: "contact", label: "العميل", render: (q) => <b>{q.contact}</b> },
          { key: "valid_until", label: "صالح حتى", render: (q) => q.valid_until || "-" },
          { key: "total", label: "الإجمالي", num: true, render: (q) => <b>{money(q.total)}</b> },
          { key: "status", label: "الحالة", render: (q) => <Badge tone={STATUS[q.status][1]}>{STATUS[q.status][0]}{q.invoice_number ? ` (${q.invoice_number})` : ""}</Badge> },
        ]} />
        <p className="mt-3 text-xs text-slate-400">عرض السعر مالوش أي قيد ولا بيخصم من المخزون. لما العميل يوافق، دوس "تحويل لفاتورة" وكل حاجة بتتسجل تلقائيًا.</p>
      </Card>
      <Modal open={form} onClose={() => setForm(false)} wide title="عرض سعر جديد">{form && <QuoteForm onDone={() => setForm(false)} />}</Modal>
      <QuoteView id={view} onClose={closeView} onInvoice={setInv} />
      <InvoiceDetail id={inv} onClose={() => setInv(null)} />
    </>
  );
}
