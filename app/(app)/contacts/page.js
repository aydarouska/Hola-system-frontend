"use client";
import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, SearchInput, Select, Tabs, useCan, useMe, useRun , useUrlRecord } from "@/components/ui";
import { money } from "@/lib/format";
import Statement from "@/components/Statement";

export default function ContactsPage() {
  const { data } = api.useGetContactsQuery();
  const [addContact, a] = api.useAddContactMutation();
  const [updateContact, u] = api.useUpdateContactMutation();
  const run = useRun();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [form, setForm] = useState(null);
  const [stId, openSt, closeSt, recHref] = useUrlRecord();
  const statement = stId ? (data || []).find((c) => c.id === stId) || null : null;
  const can = useCan(), me = useMe();
  // المندوب بيشتغل على نوع واحد بس
  const fixedType = me?.repRole === "sales" ? "customer" : me?.repRole === "purchase" ? "vendor" : null;

  const rows = useMemo(() => data?.filter((c) => (type === "all" || c.type === type) && (c.name + " " + c.phone).includes(q.trim())), [data, q, type]);
  const save = async (e) => {
    e.preventDefault();
    if (await run(form.id ? updateContact(form) : addContact(form), form.id ? "اتعدّلت البيانات" : "اتضافت الجهة")) setForm(null);
  };

  return (
    <>
      <Card title={fixedType === "customer" ? "العملاء" : fixedType === "vendor" ? "الموردون" : "العملاء والموردون"} exportTitle={fixedType === "customer" ? "أرصدة العملاء" : fixedType === "vendor" ? "أرصدة الموردين" : "أرصدة العملاء والموردين"} actions={can("contacts.manage") && <Button onClick={() => setForm({ name: "", type: fixedType || (type === "vendor" ? "vendor" : "customer"), phone: "" })}><Plus size={16} /> جهة جديدة</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="بحث بالاسم أو التليفون..." />
          {!fixedType && <Tabs value={type} onChange={setType} tabs={[["all", "الكل"], ["customer", "العملاء"], ["vendor", "الموردون"]]} />}
        </div>
        <DataTable rows={rows} onRowClick={(c) => openSt(c.id)} rowHref={(c) => recHref(c.id)} empty="لا توجد جهات مطابقة" columns={[
          { key: "name", label: "الاسم", render: (c) => <span className="font-semibold">{c.name}</span> },
          { key: "type", label: "النوع", render: (c) => <Badge tone={c.type === "customer" ? "blue" : "gray"}>{c.type === "customer" ? "عميل" : "مورد"}</Badge> },
          { key: "phone", label: "التليفون", render: (c) => <span dir="ltr">{c.phone}</span> },
          { key: "invoices", label: "عدد الفواتير", num: true },
          { key: "balance", label: "الرصيد المستحق", num: true, render: (c) => <b className={c.balance ? "text-flag" : ""}>{money(c.balance)}</b> },
          { key: "edit", label: "", render: (c) => (
            <button onClick={(e) => { e.stopPropagation(); setForm({ id: c.id, name: c.name, type: c.type, phone: c.phone || "", vat_no: c.vat_no || "", payment_terms: c.payment_terms ?? 0 }); }} className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer" aria-label="تعديل"><Pencil size={15} /></button>
          ) },
        ].filter((c) => c.key !== "edit" || can("contacts.manage"))} />
        <p className="mt-3 text-xs text-slate-400">دوس على أي عميل أو مورد عشان تفتح كشف حسابه.</p>
      </Card>

      <Statement contact={statement} onClose={closeSt} />

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "تعديل البيانات" : "جهة جديدة"}>
        {form && (
          <form onSubmit={save} className="grid gap-4">
            <Field label="الاسم"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="النوع">
                <Select value={form.type} disabled={!!fixedType} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="customer">عميل</option><option value="vendor">مورد</option>
                </Select>
              </Field>
              <Field label="التليفون"><Input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            </div>
            <Field label="مدة السداد بالأيام (0 = نقدي)"><Input dir="ltr" type="number" min="0" step="1" value={form.payment_terms ?? 0} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} /></Field>
            <Field label="الرقم الضريبي (اختياري، للشركات المسجلة)"><Input dir="ltr" inputMode="numeric" value={form.vat_no || ""} onChange={(e) => setForm({ ...form, vat_no: e.target.value })} placeholder="300000000000003" /></Field>
            <Button type="submit" disabled={a.isLoading || u.isLoading}>حفظ</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
