"use client";
import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Empty, Field, Input, Loading, Modal, SearchInput, Select, Tabs, useCan, useCurrency, useRun , useUrlRecord } from "@/components/ui";
import { cls, money, toCents } from "@/lib/format";
import RepReport, { LimitBar } from "@/components/RepReport";

const num = "px-3 py-2.5 text-left tabular-nums";

export default function RepsPage() {
  const can = useCan();
  const { data } = api.useGetRepsQuery();
  const [addRep, a] = api.useAddRepMutation();
  const [updateRep, u] = api.useUpdateRepMutation();
  const run = useRun();
  const cur = useCurrency();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [form, setForm] = useState(null);
  const [selected, setSelected, closeSelected, recHref] = useUrlRecord();

  const rows = useMemo(() => data?.filter((r) => (type === "all" || r.type === type) && (r.name + " " + (r.phone || "")).includes(q.trim())), [data, q, type]);
  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, credit_limit: toCents(form.credit_limit) };
    if (await run(form.id ? updateRep(body) : addRep(body), form.id ? "اتعدّلت بيانات المندوب" : "اتضاف المندوب")) setForm(null);
  };
  if (selected) return <RepReport id={selected} onBack={closeSelected} />;

  const total = (k) => (rows || []).reduce((s, r) => s + r[k], 0);
  return (
    <>
      <Card title="المندوبون وحدود المديونية" actions={can("reps.manage") && <Button onClick={() => setForm({ name: "", type: type === "purchase" ? "purchase" : "sales", phone: "", credit_limit: "", active: true })}><Plus size={16} /> مندوب جديد</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="بحث بالاسم أو التليفون..." />
          <Tabs value={type} onChange={setType} tabs={[["all", "الكل"], ["sales", "مندوبو المبيعات"], ["purchase", "مندوبو المشتريات"]]} />
        </div>
        <DataTable rows={rows} onRowClick={(r) => setSelected(r.id)} rowHref={(r) => recHref(r.id)} empty="لا يوجد مندوبون. ضيف أول مندوب." columns={[
          { key: "name", label: "المندوب", render: (r) => <span className="font-semibold">{r.name}</span> },
          { key: "type", label: "النوع", render: (r) => <Badge tone={r.type === "sales" ? "blue" : "gray"}>{r.type === "sales" ? "مبيعات" : "مشتريات"}</Badge> },
          { key: "invoices", label: "الفواتير", num: true },
          { key: "invoiced", label: "إجمالي البضاعة", num: true, render: (r) => money(r.invoiced) },
          { key: "paid", label: "المسدَّد", num: true, render: (r) => money(r.paid) },
          { key: "balance", label: "المديونية", num: true, render: (r) => <b className={r.balance ? "text-flag" : ""}>{money(r.balance)}</b> },
          { key: "credit_limit", label: "حد المديونية", num: true, render: (r) => (r.credit_limit ? money(r.credit_limit) : "-") },
          { key: "usage", label: "الاستخدام", render: (r) => <LimitBar rep={r} /> },
          { key: "active", label: "", render: (r) => (r.active ? null : <Badge tone="red">موقوف</Badge>) },
          { key: "edit", label: "", render: (r) => (
            <button onClick={(e) => { e.stopPropagation(); setForm({ id: r.id, name: r.name, type: r.type, phone: r.phone || "", credit_limit: r.credit_limit ? String(r.credit_limit / 100) : "", active: !!r.active }); }}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer" aria-label="تعديل"><Pencil size={15} /></button>
          ) },
        ].filter((c) => c.key !== "edit" || can("reps.manage"))} footer={rows?.length ? (
          <tfoot><tr className="bg-slate-50 font-bold">
            <td colSpan={3} className="px-3 py-2.5">الإجمالي</td>
            <td dir="ltr" className={num}>{money(total("invoiced"))}</td><td dir="ltr" className={num}>{money(total("paid"))}</td>
            <td dir="ltr" className={cls(num, "text-flag")}>{money(total("balance"))}</td><td colSpan={4} />
          </tr></tfoot>
        ) : null} />
        <p className="mt-3 text-xs text-slate-400">دوس على أي مندوب عشان تفتح تقرير مديونيته بالتفصيل. المندوب بيتحدد في الفاتورة وقت إنشائها.</p>
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "تعديل مندوب" : "مندوب جديد"}>
        {form && (
          <form onSubmit={save} className="grid gap-4">
            <Field label="اسم المندوب"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="النوع">
                <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                  <option value="sales">مندوب مبيعات</option><option value="purchase">مندوب مشتريات</option>
                </Select>
              </Field>
              <Field label="التليفون"><Input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            </div>
            <Field label={`أقصى مديونية مسموحة (${cur})`}>
              <Input dir="ltr" type="number" min="0" step="0.01" placeholder="سيبه فاضي = بدون حد" value={form.credit_limit} onChange={(e) => setForm({ ...form, credit_limit: e.target.value })} />
            </Field>
            <p className="text-xs text-slate-400">لو المندوب وصل للحد، النظام بيرفض أي فاتورة جديدة عليه لحد ما مديونيته تقل أو الأدمن يرفع الحد.</p>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-royal-600" />
              مندوب نشط (الموقوف مبيظهرش في الفواتير الجديدة)
            </label>
            <Button type="submit" disabled={a.isLoading || u.isLoading}>حفظ</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
