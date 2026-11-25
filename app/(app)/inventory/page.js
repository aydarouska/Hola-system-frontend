"use client";
import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, SearchInput, Tabs, useCan, useRun } from "@/components/ui";
import { money, toCents } from "@/lib/format";

const blank = { sku: "", name: "", cost: "", price: "" };

export default function InventoryPage() {
  const can = useCan();
  const { data } = api.useGetProductsQuery();
  const [addProduct, a] = api.useAddProductMutation();
  const [updateProduct, u] = api.useUpdateProductMutation();
  const run = useRun();
  const [tab, setTab] = useState("products");
  const [q, setQ] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [form, setForm] = useState(null); // null = مقفول، فيه id = تعديل

  const products = useMemo(() => data?.products.filter((p) => (!lowOnly || p.qty <= 5) && (p.sku + " " + p.name).toLowerCase().includes(q.trim().toLowerCase())), [data, q, lowOnly]);
  const showCost = !!data?.products?.length && data.products[0].cost !== undefined; // مندوب المبيعات ميشوفش التكلفة
  const value = (products || []).reduce((s, p) => s + p.qty * (p.cost || 0), 0);
  const save = async (e) => {
    e.preventDefault();
    const ok = form.id
      ? await run(updateProduct({ id: form.id, name: form.name, price: toCents(form.price), min_qty: parseInt(form.min_qty) || 0 }), "اتعدّل الصنف")
      : await run(addProduct({ sku: form.sku, name: form.name, cost: toCents(form.cost), price: toCents(form.price), min_qty: parseInt(form.min_qty) || 0 }), "اتضاف الصنف");
    if (ok) setForm(null);
  };

  return (
    <>
      <Card title="المخزون" exportTitle="المخزون" actions={can("inventory.manage") && <Button onClick={() => setForm(blank)}><Plus size={16} /> صنف جديد</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Tabs value={tab} onChange={setTab} tabs={[["products", "الأصناف"], ["moves", "حركات المخزون"]]} />
          {tab === "products" && <>
            <SearchInput value={q} onChange={setQ} placeholder="بحث بالكود أو الاسم..." />
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
              <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} className="h-4 w-4 accent-royal-600" /> المنخفض فقط
            </label>
            {showCost && <span className="ms-auto rounded-xl bg-royal-50 px-4 py-2 text-sm font-bold text-royal-700">قيمة المخزون: <span dir="ltr">{money(value)}</span></span>}
          </>}
        </div>
        {tab === "products" ? (
          <DataTable rows={products} empty="لا توجد أصناف مطابقة. ضيف أول صنف." columns={[
            { key: "sku", label: "الكود" }, { key: "name", label: "الصنف", render: (p) => <span className="font-semibold">{p.name}</span> },
            { key: "cost", label: "متوسط التكلفة", num: true, render: (p) => money(p.cost) },
            { key: "price", label: "سعر البيع", num: true, render: (p) => money(p.price) },
            { key: "qty", label: "الكمية", num: true, render: (p) => <b>{p.qty}</b> },
            { key: "value", label: "القيمة", num: true, render: (p) => money(p.qty * p.cost) },
            { key: "low", label: "", render: (p) => (p.qty <= 5 ? <Badge tone="red">مخزون منخفض</Badge> : <Badge tone="green">متوفر</Badge>) },
            { key: "edit", label: "", render: (p) => (
              <button onClick={() => setForm({ id: p.id, sku: p.sku, name: p.name, price: String(p.price / 100), min_qty: String(p.min_qty || 0) })} className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer" aria-label="تعديل"><Pencil size={15} /></button>
            ) },
          ].filter((c) => (showCost || !["cost", "value"].includes(c.key)) && (can("inventory.manage") || c.key !== "edit"))} />
        ) : (
          <DataTable rows={data?.moves} empty="لا توجد حركات بعد. الحركات بتتسجل من الفواتير." columns={[
            { key: "date", label: "التاريخ" }, { key: "name", label: "الصنف" }, { key: "ref", label: "المرجع" },
            { key: "qty", label: "الكمية", num: true, render: (m) => <b className={m.qty > 0 ? "text-emerald-600" : "text-flag"}>{m.qty > 0 ? "+" : ""}{m.qty}</b> },
          ]} />
        )}
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? `تعديل الصنف ${form.sku}` : "صنف جديد"}>
        {form && (
          <form onSubmit={save} className="grid gap-4">
            {!form.id && <Field label="الكود (SKU)"><Input dir="ltr" required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} /></Field>}
            <Field label="اسم الصنف"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-4">
              {!form.id && <Field label="التكلفة المبدئية"><Input dir="ltr" type="number" min="0" step="0.01" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} /></Field>}
              <Field label="سعر البيع"><Input dir="ltr" type="number" min="0" step="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
              <Field label="حد إعادة الطلب (تنبيه لما الكمية توصل له)"><Input dir="ltr" type="number" min="0" step="1" value={form.min_qty || ""} onChange={(e) => setForm({ ...form, min_qty: e.target.value })} placeholder="0" /></Field>
            </div>
            <p className="text-xs text-slate-400">الكمية بتبدأ بصفر، وبتزيد بفواتير المشتريات وتنقص بفواتير المبيعات. التكلفة بتتحدث تلقائيًا بالمتوسط المرجح.</p>
            <Button type="submit" disabled={a.isLoading || u.isLoading}>حفظ</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
