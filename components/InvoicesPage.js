"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MessageCircle, Plus, Trash2 } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Empty, Field, Input, Loading, Modal, SearchInput, Select, Tabs, useCan, useMe, useRun , useUrlRecord } from "@/components/ui";
import { money, toCents, today, waLink } from "@/lib/format";
import Attachments from "@/components/Attachments";

const statusOf = (i) => (i.total === i.paid ? "paid" : i.paid ? "partial" : "unpaid");
const STATUS = { paid: ["مدفوعة", "green"], partial: ["مدفوعة جزئيًا", "amber"], unpaid: ["غير مدفوعة", "red"] };
const statusBadge = (i) => { const [label, tone] = STATUS[statusOf(i)]; return <Badge tone={tone}>{label}</Badge>; };

function InvoiceForm({ kind, onDone }) {
  const sale = kind === "sale";
  const { data: contacts } = api.useGetContactsQuery();
  const { data: inv } = api.useGetProductsQuery();
  const { data: reps = [] } = api.useGetRepsQuery();
  const [addInvoice, { isLoading }] = api.useAddInvoiceMutation();
  const run = useRun();
  const me = useMe();
  const [head, setHead] = useState({ contact_id: "", rep_id: "", date: today(), due_days: "" });
  const [lines, setLines] = useState([{ product_id: "", qty: "1", price: "" }]);
  const { data: st } = api.useGetSettingsQuery();
  const vatOn = st?.vat_enabled === "1", rate = vatOn ? Number(st?.vat_rate) || 0 : 0;
  const [withVat, setWithVat] = useState(true);
  if (!contacts || !inv) return <Loading />;

  const myReps = reps.filter((r) => r.active && r.type === (sale ? "sales" : "purchase"));
  // المندوب الفاتورة بتتسجل باسمه تلقائيًا
  const lockedRep = me?.repRole ? myReps.find((r) => r.id === me.rep?.id) : null;
  const rep = lockedRep || myReps.find((r) => r.id === +head.rep_id);
  if (me?.repRole && !me.rep) return <Empty text="حسابك مش مربوط بمندوب، فمتقدرش تعمل فواتير. كلّم مدير النظام." />;
  const parties = contacts.filter((c) => c.type === (sale ? "customer" : "vendor")), products = inv.products;
  if (!products.length) return <Empty text={<>مفيش أصناف لسه. ضيف صنف من <Link href="/inventory" className="font-bold text-royal-600 underline">شاشة المخزون</Link> الأول.</>} />;
  if (!parties.length) return <Empty text={<>ضيف {sale ? "عميل" : "مورد"} من <Link href="/contacts" className="font-bold text-royal-600 underline">شاشة العملاء والموردون</Link> الأول.</>} />;

  const set = (i, patch) => setLines(lines.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pick = (i, id) => {
    const p = products.find((x) => x.id === +id);
    set(i, { product_id: id, price: p ? String((sale ? p.price : p.cost) / 100) : "" });
  };
  const sub = (l) => (parseInt(l.qty) || 0) * toCents(l.price);
  const subtotal = lines.reduce((s, l) => s + sub(l), 0);
  const vat = withVat ? Math.round(subtotal * rate / 100) : 0, total = subtotal + vat;
  const save = async () => {
    const body = { kind, vat: withVat, contact_id: +(head.contact_id || parties[0].id), rep_id: head.rep_id ? +head.rep_id : null, date: head.date,
      ...(head.due_days !== "" ? { due_days: parseInt(head.due_days) || 0 } : {}),
      lines: lines.filter((l) => l.product_id).map((l) => ({ product_id: +l.product_id, qty: parseInt(l.qty) || 0, price: toCents(l.price) })) };
    if (await run(addInvoice(body), "اتحفظت الفاتورة واترحّل قيدها")) onDone();
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label={sale ? "العميل" : "المورد"}>
          <Select value={head.contact_id} onChange={(e) => setHead({ ...head, contact_id: e.target.value, due_days: "" })}>
            {parties.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label={sale ? "مندوب المبيعات" : "مندوب المشتريات"}>
          {me?.repRole ? <Input value={me.rep?.name || ""} disabled /> : (
            <Select value={head.rep_id} onChange={(e) => setHead({ ...head, rep_id: e.target.value })}>
              <option value="">بدون مندوب</option>
              {myReps.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </Select>
          )}
        </Field>
        <Field label="التاريخ"><Input type="date" value={head.date} onChange={(e) => setHead({ ...head, date: e.target.value })} /></Field>
        <Field label="الاستحقاق بعد (يوم)">
          <Input dir="ltr" type="number" min="0" step="1" value={head.due_days}
            placeholder={String(parties.find((c) => c.id === +(head.contact_id || parties[0]?.id))?.payment_terms ?? 0)}
            onChange={(e) => setHead({ ...head, due_days: e.target.value })} />
        </Field>
      </div>
      {rep?.credit_limit > 0 && (
        <p className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${rep.balance + total > rep.credit_limit ? "bg-flag-50 text-flag" : "bg-royal-50 text-royal-700"}`}>
          حد مديونية {rep.name}: <span dir="ltr">{money(rep.credit_limit)}</span> · المديونية الحالية: <span dir="ltr">{money(rep.balance)}</span> · المتاح: <span dir="ltr">{money(rep.available)}</span>
          {rep.balance + total > rep.credit_limit && " · الفاتورة دي هتتخطى الحد ومش هتتحفظ"}
        </p>
      )}
      <table className="w-full text-sm">
        <thead><tr className="text-slate-500"><th className="pb-2 text-start font-semibold">الصنف</th><th className="w-24 pb-2 text-start font-semibold">الكمية</th><th className="w-32 pb-2 text-start font-semibold">{sale ? "سعر البيع" : "سعر الشراء"}</th><th className="w-28 pb-2 text-left font-semibold">الإجمالي</th><th className="w-8" /></tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td className="py-1 pe-2">
                <Select value={l.product_id} onChange={(e) => pick(i, e.target.value)}>
                  <option value="">اختار صنف...</option>
                  {products.map((p) => <option key={p.id} value={p.id}>{p.name} (متاح {p.qty})</option>)}
                </Select>
              </td>
              <td className="py-1 pe-2"><Input dir="ltr" type="number" min="1" step="1" value={l.qty} onChange={(e) => set(i, { qty: e.target.value })} /></td>
              <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" value={l.price} onChange={(e) => set(i, { price: e.target.value })} /></td>
              <td dir="ltr" className="text-left font-semibold tabular-nums">{money(sub(l))}</td>
              <td>{lines.length > 1 && <button onClick={() => setLines(lines.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-flag cursor-pointer" aria-label="حذف السطر"><Trash2 size={16} /></button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {vatOn && (
        <div className="grid gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
          <label className="flex items-center gap-2 font-semibold text-slate-700">
            <input type="checkbox" checked={withVat} onChange={(e) => setWithVat(e.target.checked)} className="h-4 w-4 accent-royal-600" />
            فاتورة خاضعة لضريبة القيمة المضافة {rate}% (الأسعار قبل الضريبة)
          </label>
          <div className="flex justify-between"><span>الإجمالي قبل الضريبة</span><span dir="ltr" className="tabular-nums">{money(subtotal)}</span></div>
          <div className="flex justify-between"><span>ضريبة القيمة المضافة {withVat ? rate : 0}%</span><span dir="ltr" className="tabular-nums">{money(vat)}</span></div>
        </div>
      )}
      <div className="flex items-center justify-between rounded-xl bg-navy-900 px-4 py-3 font-bold text-white">
        <span>{vatOn ? "الإجمالي شامل الضريبة" : "إجمالي الفاتورة"}</span><span dir="ltr" className="text-lg tabular-nums">{money(total)}</span>
      </div>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={() => setLines([...lines, { product_id: "", qty: "1", price: "" }])}><Plus size={16} /> صنف</Button>
        <span className="flex-1" />
        <Button disabled={!total || isLoading} onClick={save}>حفظ وترحيل الفاتورة</Button>
      </div>
    </div>
  );
}

// باركود الفاتورة الإلكترونية (QR) بمواصفات هيئة الزكاة والضريبة والجمارك - المرحلة الأولى:
// TLV: 1 اسم البائع، 2 الرقم الضريبي، 3 وقت الفاتورة، 4 الإجمالي شامل الضريبة، 5 قيمة الضريبة → Base64
function zatcaTLV(fields) {
  const enc = new TextEncoder();
  const parts = [];
  fields.forEach((v, i) => { const b = enc.encode(String(v)); parts.push(i + 1, b.length, ...b); });
  let bin = "";
  new Uint8Array(parts).forEach((x) => { bin += String.fromCharCode(x); });
  return btoa(bin);
}
function InvoiceQR({ inv, settings }) {
  const [src, setSrc] = useState("");
  const tlv = zatcaTLV([settings.company || "", settings.tax_no || "", new Date(inv.created_at || inv.date).toISOString().replace(/\.\d+Z$/, "Z"),
    (inv.total / 100).toFixed(2), (inv.vat / 100).toFixed(2)]);
  useEffect(() => {
    let live = true;
    import("qrcode").then((Q) => Q.toDataURL(tlv, { errorCorrectionLevel: "M", margin: 1, width: 220 })).then((u) => live && setSrc(u));
    return () => { live = false; };
  }, [tlv]);
  return src ? <img src={src} alt="باركود الفاتورة الإلكترونية" className="h-36 w-36" /> : null;
}

function ReturnForm({ inv, cash, onDone }) {
  const [createReturn, { isLoading }] = api.useReturnInvoiceMutation();
  const run = useRun();
  const sale = inv.kind === "sale";
  const [qty, setQty] = useState({});
  const [f, setF] = useState({ date: today(), reason: "", refund_account_id: "" });
  const rate = Number(inv.vat_rate) || 0;
  const open = inv.lines.filter((l) => l.qty > l.returned);
  const sub = open.reduce((s, l) => s + (parseInt(qty[l.id]) || 0) * l.price, 0);
  const vat = Math.round(sub * rate / 100), total = sub + vat, rest = inv.total - inv.paid;
  const refund = Math.max(0, total - rest);
  const submit = async (all) => {
    const body = { id: inv.id, date: f.date, reason: f.reason, all, refund_account_id: f.refund_account_id ? +f.refund_account_id : cash[0]?.id,
      lines: open.map((l) => ({ invoice_line_id: l.id, qty: parseInt(qty[l.id]) || 0 })).filter((l) => l.qty > 0) };
    if (await run(createReturn(body), all ? "اتلغت الفاتورة بمرتجع كامل" : "اتسجل المرتجع")) onDone();
  };
  return (
    <div className="no-print grid gap-3 rounded-xl border border-flag/30 bg-flag-50/50 p-4">
      <p className="font-bold text-navy-900">{sale ? "مرتجع مبيعات" : "مرتجع مشتريات"} / إلغاء الفاتورة</p>
      <table className="w-full text-sm"><thead><tr className="text-slate-500"><th className="text-start">الصنف</th><th className="text-start">المباع</th><th className="text-start">رجع قبل كده</th><th className="w-28 text-start">الكمية المرتجعة</th></tr></thead>
        <tbody>{open.map((l) => (
          <tr key={l.id}><td className="py-1">{l.name}</td><td>{l.qty}</td><td>{l.returned}</td>
            <td><Input dir="ltr" type="number" min="0" max={l.qty - l.returned} step="1" value={qty[l.id] || ""} onChange={(e) => setQty({ ...qty, [l.id]: e.target.value })} /></td></tr>
        ))}</tbody></table>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="التاريخ"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="السبب (إلزامي)" className="sm:col-span-2"><Input value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} placeholder="تالف / خطأ في الفاتورة / ..." /></Field>
      </div>
      {(inv.paid > 0) && (
        <Field label={sale ? "لو العميل دافع، الفرق يترد له من" : "لو دفعت للمورد، الفرق يرجع في"}>
          <Select value={f.refund_account_id} onChange={(e) => setF({ ...f, refund_account_id: e.target.value })}>
            {cash.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
      )}
      {sub > 0 && <p className="text-sm">قيمة المرتجع: <b dir="ltr">{money(sub)}</b>{rate ? <> + ضريبة <b dir="ltr">{money(vat)}</b> = <b dir="ltr">{money(total)}</b></> : null}
        {refund > 0 && <> · هيترد <b dir="ltr">{money(refund)}</b> {sale ? "للعميل" : "من المورد"}</>}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={!sub || isLoading} onClick={() => submit(false)}>تسجيل المرتجع</Button>
        <Button variant="danger" disabled={isLoading} onClick={() => submit(true)}>إلغاء الفاتورة بالكامل (مرتجع كامل)</Button>
      </div>
      <p className="text-xs text-slate-500">الفاتورة مبتتمسحش. الإلغاء بيعمل مرتجع كامل بقيد عكسي، والبضاعة بترجع المخزن، وكله بيفضل ظاهر في السجل.</p>
    </div>
  );
}

export function InvoiceDetail({ id, onClose }) {
  const { data: inv } = api.useGetInvoiceQuery(id, { skip: !id });
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const { data: settings = {} } = api.useGetSettingsQuery();
  const [payInvoice, { isLoading }] = api.usePayInvoiceMutation();
  const run = useRun();
  const can = useCan();
  const [pay, setPay] = useState({ amount: "", withheld: "", account_id: "", date: today() });
  const [showReturn, setShowReturn] = useState(false);
  const cash = accounts.filter((a) => a.is_cash);
  const loaded = inv && inv.id === id;
  const sale = inv?.kind === "sale", rest = loaded ? inv.total - inv.paid : 0;
  const taxed = loaded && inv.vat > 0;
  // فاتورة ضريبية (للعميل المسجل ضريبيًا) أو فاتورة ضريبية مبسطة (للأفراد)
  const docTitle = !loaded ? "فاتورة" : sale
    ? `${taxed ? (inv.contact_vat_no ? "فاتورة ضريبية" : "فاتورة ضريبية مبسطة") : "فاتورة مبيعات"} رقم ${inv.number}`
    : `فاتورة مشتريات رقم ${inv.number}`;
  const canReturn = loaded && can("returns") && inv.lines.some((l) => l.qty > l.returned);
  const submit = async (e) => {
    e.preventDefault();
    const body = { id, amount: pay.amount ? toCents(pay.amount) : rest, withheld: toCents(pay.withheld), account_id: +(pay.account_id || cash[0]?.id), date: pay.date };
    if (await run(payInvoice(body), sale ? "تم تسجيل التحصيل" : "تم تسجيل السداد")) setPay({ ...pay, amount: "", withheld: "" });
  };

  return (
    <Modal open={!!id} onClose={() => { setShowReturn(false); onClose(); }} wide title={docTitle} exportTitle={loaded ? docTitle : null}>
      {!loaded ? <Loading /> : (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <table className="text-sm [&_td]:py-1 [&_td]:pe-4"><tbody>
              <tr><td className="font-bold text-slate-500">{sale ? "العميل" : "المورد"}</td><td className="font-bold">{inv.contact}</td></tr>
              {inv.contact_vat_no && <tr><td className="font-bold text-slate-500">الرقم الضريبي للعميل</td><td dir="ltr" className="text-start">{inv.contact_vat_no}</td></tr>}
              <tr><td className="font-bold text-slate-500">رقم الفاتورة</td><td>{inv.number}</td></tr>
              <tr><td className="font-bold text-slate-500">التاريخ</td><td>{inv.date}</td></tr>
              {inv.due_date && inv.due_date !== inv.date && <tr><td className="font-bold text-slate-500">تاريخ الاستحقاق</td><td>{inv.due_date}</td></tr>}
              {inv.rep && <tr><td className="font-bold text-slate-500">المندوب</td><td>{inv.rep}</td></tr>}
              {inv.note && <tr><td className="font-bold text-slate-500">ملاحظة</td><td><Badge tone="amber">{inv.note}</Badge></td></tr>}
              <tr className="no-print"><td className="font-bold text-slate-500">الحالة</td><td>{statusBadge(inv)} {inv.returned > 0 && <Badge tone="red">فيها مرتجع {money(inv.returned)}</Badge>}</td></tr>
              <tr className="no-print"><td className="font-bold text-slate-500">القيد / بواسطة</td><td>{inv.entry_id} · {inv.created_by_name || "-"}</td></tr>
            </tbody></table>
            {sale && taxed && settings.einvoice_enabled !== "0" && (settings.tax_no ? <div className="text-center"><InvoiceQR inv={inv} settings={settings} /><p className="text-[10px] text-slate-400">باركود الفاتورة الإلكترونية</p></div>
              : <p className="no-print max-w-56 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">اكتب الرقم الضريبي للشركة في الإعدادات عشان الباركود يظهر.</p>)}
          </div>
          {inv.lines.length > 0 && <DataTable rows={inv.lines} columns={[
            { key: "sku", label: "الكود" }, { key: "name", label: "الصنف" }, { key: "qty", label: "الكمية", num: true },
            { key: "price", label: taxed ? "السعر قبل الضريبة" : "السعر", num: true, render: (l) => money(l.price) },
            { key: "sub", label: "الإجمالي", num: true, render: (l) => <b>{money(l.qty * l.price)}</b> },
            ...(taxed ? [{ key: "vat", label: `الضريبة ${Number(inv.vat_rate)}%`, num: true, render: (l) => money(Math.round(l.qty * l.price * Number(inv.vat_rate) / 100)) }] : []),
            ...(inv.returned > 0 ? [{ key: "returned", label: "مرتجع", num: true, render: (l) => (l.returned ? <span className="text-flag">{l.returned}</span> : "") }] : []),
          ]} />}
          <table className="ms-auto w-full max-w-sm text-sm [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2"><tbody>
            {taxed && <tr><td>الإجمالي قبل الضريبة</td><td dir="ltr">{money(inv.subtotal)}</td></tr>}
            {taxed && <tr><td>ضريبة القيمة المضافة {Number(inv.vat_rate)}%</td><td dir="ltr">{money(inv.vat)}</td></tr>}
            <tr className="bg-royal-50 font-extrabold"><td>{taxed ? "الإجمالي شامل الضريبة" : "الإجمالي"}</td><td dir="ltr">{money(inv.total)}</td></tr>
            <tr><td>{sale ? "المحصّل" : "المدفوع"} {inv.returned > 0 && "(شامل المرتجعات)"}</td><td dir="ltr">{money(inv.paid)}</td></tr>
            <tr className="font-bold"><td>الباقي</td><td dir="ltr" className={rest ? "text-flag" : ""}>{money(rest)}</td></tr>
          </tbody></table>
          {inv.payments.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-bold text-navy-900">{sale ? "التحصيلات والمرتجعات" : "المدفوعات والمرتجعات"}</h4>
              <DataTable rows={inv.payments} columns={[
                { key: "date", label: "التاريخ" }, { key: "note", label: "البيان", render: (p) => p.note || (sale ? "تحصيل" : "سداد") },
                { key: "entry_id", label: "قيد رقم" }, { key: "amount", label: "المبلغ", num: true, render: (p) => money(p.amount) },
              ]} />
            </div>
          )}
          {inv.returns.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-bold text-navy-900">المرتجعات</h4>
              <DataTable rows={inv.returns} columns={[
                { key: "number", label: "رقم المرتجع" }, { key: "date", label: "التاريخ" }, { key: "reason", label: "السبب" },
                { key: "total", label: "القيمة", num: true, render: (r) => money(r.total) },
                { key: "refund", label: "اترد نقدًا", num: true, render: (r) => (r.refund ? money(r.refund) : "-") },
                { key: "by", label: "بواسطة", render: (r) => r.created_by_name || "" },
              ]} />
            </div>
          )}
          {rest > 0 && can("invoices.pay") && (
            <form onSubmit={submit} className="no-print grid gap-3 rounded-xl border border-royal-100 bg-royal-50/60 p-4 sm:grid-cols-3 sm:items-end">
              <Field label="المبلغ"><Input dir="ltr" type="number" min="0.01" step="0.01" placeholder={money(rest)} value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
              <Field label="منه ضريبة خصم من المنبع"><Input dir="ltr" type="number" min="0" step="0.01" placeholder="0" value={pay.withheld} onChange={(e) => setPay({ ...pay, withheld: e.target.value })} /></Field>
              <Field label={sale ? "يُحصَّل في" : "يُسدَّد من"}>
                <Select value={pay.account_id} onChange={(e) => setPay({ ...pay, account_id: e.target.value })}>
                  {cash.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </Select>
              </Field>
              <Field label="التاريخ"><Input type="date" value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
              <Button type="submit" disabled={isLoading}>{sale ? "تسجيل تحصيل" : "تسجيل سداد"}</Button>
              <p className="text-xs text-slate-500 sm:col-span-3">سيب المبلغ فاضي عشان تدفع الباقي كله.</p>
            </form>
          )}
          <Attachments refType="invoice" refId={inv.id} />
          <div className="no-print flex flex-wrap gap-2">
            {inv.contact_phone && (
              <a target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700"
                href={waLink(inv.contact_phone, `السلام عليكم ${inv.contact}،\n${docTitle} بتاريخ ${inv.date}\n` +
                  (taxed ? `الإجمالي قبل الضريبة: ${money(inv.subtotal)}\nضريبة القيمة المضافة: ${money(inv.vat)}\n` : "") +
                  `الإجمالي: ${money(inv.total)} ${settings.currency || ""}\nالمدفوع: ${money(inv.paid)}\nالمتبقي: ${money(rest)}` +
                  (rest && inv.due_date ? `\nتاريخ الاستحقاق: ${inv.due_date}` : "") + `\n\nمع الشكر،\n${settings.company || ""}`, settings.phone_cc || "966")}>
                <MessageCircle size={16} /> إرسال على واتساب
              </a>
            )}
            {canReturn && !showReturn && <Button variant="outline" onClick={() => setShowReturn(true)}>مرتجع / إلغاء الفاتورة</Button>}
          </div>
          {canReturn && showReturn && <ReturnForm inv={inv} cash={cash} onDone={() => setShowReturn(false)} />}
        </div>
      )}
    </Modal>
  );
}

export default function InvoicesPage({ kind }) {
  const sale = kind === "sale";
  const { data } = api.useGetInvoicesQuery(kind);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false);
  const [detail, openDetail, closeDetail, recHref] = useUrlRecord();
  const can = useCan();
  const rows = useMemo(() => data?.filter((i) => (status === "all" || statusOf(i) === status) && (i.contact + " " + (i.rep || "") + " " + i.number + " " + i.date).includes(q.trim())), [data, q, status]);
  const sum = (k) => (rows || []).reduce((s, i) => s + i[k], 0);

  return (
    <>
      <Card title={sale ? "فواتير المبيعات" : "فواتير المشتريات"} exportTitle={sale ? "فواتير المبيعات" : "فواتير المشتريات"} actions={can(sale ? "sales.create" : "purchases.create") && <Button onClick={() => setOpen(true)}><Plus size={16} /> فاتورة جديدة</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder={`بحث باسم ${sale ? "العميل" : "المورد"} أو المندوب أو الرقم...`} />
          <Tabs value={status} onChange={setStatus} tabs={[["all", "الكل"], ["unpaid", "غير مدفوعة"], ["partial", "جزئية"], ["paid", "مدفوعة"]]} />
        </div>
        <DataTable rows={rows} onRowClick={(i) => openDetail(i.id)} rowHref={(i) => recHref(i.id)} empty="لا توجد فواتير مطابقة" columns={[
          { key: "number", label: "رقم" }, { key: "date", label: "التاريخ" },
          { key: "contact", label: sale ? "العميل" : "المورد", render: (i) => <span className="font-semibold">{i.contact}</span> },
          { key: "rep", label: "المندوب", render: (i) => i.rep || <span className="text-slate-300">-</span> },
          { key: "total", label: "الإجمالي", num: true, render: (i) => money(i.total) },
          { key: "paid", label: "المدفوع", num: true, render: (i) => money(i.paid) },
          { key: "rest", label: "الباقي", num: true, render: (i) => <b>{money(i.total - i.paid)}</b> },
          { key: "status", label: "الحالة", render: (i) => (i.returned && i.returned >= i.total ? <Badge tone="gray">ملغاة</Badge> : <>{statusBadge(i)}{i.returned > 0 && <Badge tone="red">مرتجع</Badge>}</>) },
        ]} footer={rows?.length ? (
          <tfoot><tr className="bg-slate-50 font-bold">
            <td colSpan={4} className="px-3 py-2.5">الإجمالي ({rows.length} فاتورة)</td>
            <td dir="ltr" className="px-3 py-2.5 text-left tabular-nums">{money(sum("total"))}</td>
            <td dir="ltr" className="px-3 py-2.5 text-left tabular-nums">{money(sum("paid"))}</td>
            <td dir="ltr" className="px-3 py-2.5 text-left tabular-nums">{money(sum("total") - sum("paid"))}</td><td />
          </tr></tfoot>
        ) : null} />
      </Card>
      <Modal open={open} onClose={() => setOpen(false)} wide title={`فاتورة ${sale ? "مبيعات" : "مشتريات"} جديدة`}>
        {open && <InvoiceForm kind={kind} onDone={() => setOpen(false)} />}
      </Modal>
      <InvoiceDetail id={detail} onClose={closeDetail} />
    </>
  );
}
