"use client";
import { useEffect, useState } from "react";
import { Banknote, Calculator, Plus, Trash2 } from "lucide-react";
import { useDispatch } from "react-redux";
import { api, toast } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, Select, Tabs, useRun } from "@/components/ui";
import { money, toCents, today } from "@/lib/format";

const BASE = { sales: "صافي المبيعات (قبل الضريبة وبعد المرتجعات)", collections: "التحصيلات" };

function Rates() {
  const { data } = api.useGetCommissionRatesQuery();
  const [save, { isLoading }] = api.useSaveCommissionRatesMutation();
  const run = useRun();
  const [f, setF] = useState(null);
  useEffect(() => { if (data) setF({ reps: data.reps.map((r) => ({ ...r, pct: String(r.commission_pct || ""), base: r.commission_base })), employees: data.employees.map((e) => ({ ...e, pct: String(e.commission_pct || "") })), auto: data.auto }); }, [data]);
  if (!f) return <Loading />;
  const setR = (i, p) => setF({ ...f, reps: f.reps.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  const setE = (i, p) => setF({ ...f, employees: f.employees.map((r, j) => (j === i ? { ...r, ...p } : r)) });
  const submit = (e) => {
    e.preventDefault();
    run(save({ auto: f.auto, reps: f.reps.map((r) => ({ id: r.id, pct: parseFloat(r.pct) || 0, base: r.base })), employees: f.employees.map((x) => ({ id: x.id, pct: parseFloat(x.pct) || 0 })) }), "اتحفظت النسب");
  };
  const pctInput = (v, on) => <Input dir="ltr" type="number" min="0" max="100" step="0.01" value={v} onChange={(e) => on(e.target.value)} className="!w-28" placeholder="0" />;
  return (
    <form onSubmit={submit} className="grid gap-5">
      <Card title="نسب المناديب">
        {!f.reps.length ? <p className="py-6 text-center text-sm text-slate-500">مفيش مناديب. ضيفهم من صفحة المندوبون.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-slate-500"><th className="pb-2 text-start">المندوب</th><th className="pb-2 text-start">النسبة %</th><th className="pb-2 text-start">بتتحسب على</th></tr></thead>
            <tbody>{f.reps.map((r, i) => (
              <tr key={r.id} className="border-t border-slate-100">
                <td className="py-2 font-semibold">{r.name} <span className="text-xs font-normal text-slate-400">({r.type === "sales" ? "مبيعات" : "مشتريات"})</span>{!r.active && <Badge tone="red">موقوف</Badge>}</td>
                <td className="py-2">{pctInput(r.pct, (v) => setR(i, { pct: v }))}</td>
                <td className="py-2"><Select value={r.base} onChange={(e) => setR(i, { base: e.target.value })} className="!w-auto">{Object.entries(BASE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></td>
              </tr>
            ))}</tbody>
          </table>
        )}
        <label className="mt-4 flex items-start gap-2 rounded-xl bg-royal-50/60 p-3 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={f.auto} onChange={(e) => setF({ ...f, auto: e.target.checked })} className="mt-0.5 h-4 w-4 accent-royal-600" />
          <span>سجّل عمولات المناديب تلقائيًا أول كل شهر عن الشهر اللي فات<span className="block text-xs font-normal text-slate-500">البرنامج بيحسب العمولة بالنسبة اللي فوق، ويسجل قيدها لوحده.</span></span>
        </label>
      </Card>
      <Card title="نسب الموظفين">
        {!f.employees.length ? <p className="py-6 text-center text-sm text-slate-500">مفيش موظفين. ضيفهم من صفحة المرتبات.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-slate-500"><th className="pb-2 text-start">الموظف</th><th className="pb-2 text-start">النسبة الافتراضية %</th></tr></thead>
            <tbody>{f.employees.map((x, i) => (
              <tr key={x.id} className="border-t border-slate-100">
                <td className="py-2 font-semibold">{x.name} {x.job && <span className="text-xs font-normal text-slate-400">({x.job})</span>}</td>
                <td className="py-2">{pctInput(x.pct, (v) => setE(i, { pct: v }))}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        <p className="mt-3 text-xs text-slate-500">عمولة الموظف بتتسجل من "عمولة جديدة": تكتب المبلغ اللي هتتحسب عليه النسبة (مبيعاته أو التارجت)، والقيد بيتسجل تلقائي.</p>
      </Card>
      <Button type="submit" disabled={isLoading}>حفظ النسب</Button>
    </form>
  );
}

function NewCommission({ onDone }) {
  const { data } = api.useGetCommissionRatesQuery();
  const [add, { isLoading }] = api.useAddCommissionMutation();
  const run = useRun();
  const [f, setF] = useState({ kind: "employee", person_id: "", month: today().slice(0, 7), base: "", pct: "", amount: "", note: "" });
  const people = f.kind === "rep" ? data?.reps || [] : data?.employees || [];
  const pick = (id) => { const p = people.find((x) => String(x.id) === id); setF({ ...f, person_id: id, pct: p?.commission_pct ? String(p.commission_pct) : f.pct }); };
  const amt = parseFloat(f.pct) > 0 ? Math.round(toCents(f.base) * parseFloat(f.pct) / 100) : toCents(f.amount);
  const submit = async (e) => {
    e.preventDefault();
    if (await run(add({ ...f, person_id: +f.person_id, base: toCents(f.base), pct: parseFloat(f.pct) || 0, amount: toCents(f.amount) }), "اتسجلت العمولة واتعمل قيدها")) onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="العمولة لـ">
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value, person_id: "" })}><option value="employee">موظف</option><option value="rep">مندوب</option></Select>
        </Field>
        <Field label={f.kind === "rep" ? "المندوب" : "الموظف"}>
          <Select required value={f.person_id} onChange={(e) => pick(e.target.value)}><option value="">اختار</option>{people.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
        </Field>
        <Field label="عن شهر"><Input type="month" required value={f.month} onChange={(e) => setF({ ...f, month: e.target.value })} /></Field>
        <Field label="النسبة %"><Input dir="ltr" type="number" min="0" max="100" step="0.01" value={f.pct} onChange={(e) => setF({ ...f, pct: e.target.value })} placeholder="0" /></Field>
        {parseFloat(f.pct) > 0
          ? <Field label="المبلغ اللي هتتحسب عليه النسبة" className="sm:col-span-2"><Input dir="ltr" type="number" min="0" step="0.01" required value={f.base} onChange={(e) => setF({ ...f, base: e.target.value })} placeholder="مبيعاته أو التارجت" /></Field>
          : <Field label="مبلغ العمولة (لو مفيش نسبة)" className="sm:col-span-2"><Input dir="ltr" type="number" min="0.01" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>}
      </div>
      <Field label="ملاحظة"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <div className="rounded-xl bg-slate-50 p-3 text-sm">العمولة: <b dir="ltr" data-no-tr>{money(amt)}</b> · هيتسجل قيد: مدين مصروف العمولات / دائن عمولات مستحقة.</div>
      <Button type="submit" disabled={isLoading || !amt}>تسجيل العمولة</Button>
    </form>
  );
}

export default function CommissionsPage() {
  const [tab, setTab] = useState("list");
  const [month, setMonth] = useState(today().slice(0, 7));
  const { data: list } = api.useGetCommissionsQuery(month);
  const { data: preview } = api.useGetCommissionPreviewQuery(month, { skip: tab !== "calc" });
  const { data: tre } = api.useGetTreasuryQuery(null);
  const [calc, c] = api.useCalcCommissionsMutation();
  const [pay, p] = api.usePayCommissionMutation();
  const [del] = api.useDeleteCommissionMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const [add, setAdd] = useState(false);
  const [paying, setPaying] = useState(null);
  const [payF, setPayF] = useState({ pay_account_id: "", date: today() });
  const cash = tre?.accounts || [];
  const total = (list || []).reduce((s, x) => s + x.amount, 0), unpaid = (list || []).filter((x) => !x.paid).reduce((s, x) => s + x.amount, 0);
  const pending = (preview || []).filter((r) => !r.recorded && r.amount > 0);

  return (
    <div className="space-y-5">
      <Tabs value={tab} onChange={setTab} tabs={[["list", "العمولات المسجلة"], ["calc", "حساب عمولات المناديب"], ["rates", "النسب"]]} />
      {tab !== "rates" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-slate-600">الشهر</span>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="!w-44" />
        </div>
      )}

      {tab === "list" && (
        <Card title="العمولات المسجلة" exportTitle={`العمولات - شهر ${month}`} actions={<Button onClick={() => setAdd(true)}><Plus size={16} />عمولة جديدة</Button>}>
          <DataTable rows={list} empty="مفيش عمولات في الشهر ده" columns={[
            { key: "person_name", label: "الاسم", render: (x) => <div><b>{x.person_name}</b><div className="text-xs text-slate-400">{x.kind === "rep" ? "مندوب" : "موظف"}{x.note ? ` · ${x.note}` : ""}</div></div> },
            { key: "month", label: "الشهر", render: (x) => <span data-no-tr>{x.month}</span> },
            { key: "base", label: "المحسوب عليه", num: true, render: (x) => (x.pct ? money(x.base) : "-") },
            { key: "pct", label: "النسبة", render: (x) => (x.pct ? <span dir="ltr" data-no-tr>{x.pct}%</span> : "مبلغ ثابت") },
            { key: "amount", label: "العمولة", num: true, render: (x) => <b>{money(x.amount)}</b> },
            { key: "entry_id", label: "القيد", render: (x) => <span data-no-tr>{x.entry_id}</span> },
            { key: "paid", label: "الحالة", render: (x) => (x.paid ? <Badge tone="green">اتصرفت</Badge> : <Badge tone="amber">مستحقة</Badge>) },
            { key: "act", label: "", render: (x) => !x.paid && (
              <div className="no-print flex gap-1">
                <button onClick={() => setPaying(x)} title="صرف" className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50 cursor-pointer"><Banknote size={16} /></button>
                <button onClick={() => run(del(x.id), "اتلغت العمولة واتعكس قيدها")} title="إلغاء" className="rounded-lg p-1.5 text-slate-400 hover:bg-flag-50 hover:text-flag cursor-pointer"><Trash2 size={15} /></button>
              </div>
            ) },
          ]} />
          <div className="mt-3 flex flex-wrap gap-5 text-sm"><span>إجمالي العمولات: <b dir="ltr" data-no-tr>{money(total)}</b></span><span>لسه ما اتصرفتش: <b dir="ltr" data-no-tr className="text-flag">{money(unpaid)}</b></span></div>
        </Card>
      )}

      {tab === "calc" && (
        <Card title={`عمولات المناديب عن شهر ${month}`} actions={<Button disabled={c.isLoading || !pending.length} onClick={async () => { const r = await run(calc({ month })); if (r) dispatch(toast(r.count ? `اتسجلت ${r.count} عمولة بإجمالي ${money(r.total)}` : "مفيش عمولات جديدة")); }}><Calculator size={16} />تسجيل العمولات</Button>}>
          {!preview ? <Loading /> : (
            <DataTable rows={preview} empty="مفيش مناديب ليهم نسبة. حدد النسب من تبويب النسب." columns={[
              { key: "name", label: "المندوب", render: (r) => <b>{r.name}</b> },
              { key: "base_type", label: "بتتحسب على", render: (r) => <span className="text-xs">{BASE[r.base_type]}</span> },
              { key: "base", label: "المبلغ", num: true, render: (r) => money(r.base) },
              { key: "pct", label: "النسبة", render: (r) => <span dir="ltr" data-no-tr>{r.pct}%</span> },
              { key: "amount", label: "العمولة", num: true, render: (r) => <b>{money(r.amount)}</b> },
              { key: "recorded", label: "الحالة", render: (r) => (r.recorded ? <Badge tone="green">اتسجلت</Badge> : r.amount ? <Badge tone="amber">جاهزة للتسجيل</Badge> : <Badge>مفيش مبيعات</Badge>) },
            ]} />
          )}
          <p className="mt-3 text-xs text-slate-500">لما تدوس "تسجيل العمولات" كل مندوب بيتسجل له قيد: مدين مصروف العمولات / دائن عمولات مستحقة. المندوب اللي اتسجلت عمولته في الشهر ده مش هتتكرر.</p>
        </Card>
      )}

      {tab === "rates" && <Rates />}

      <Modal open={add} onClose={() => setAdd(false)} title="عمولة جديدة">{add && <NewCommission onDone={() => setAdd(false)} />}</Modal>
      <Modal open={!!paying} onClose={() => setPaying(null)} title={paying ? `صرف عمولة: ${paying.person_name}` : ""}>
        {paying && (
          <form className="grid gap-4" onSubmit={async (e) => { e.preventDefault(); if (await run(pay({ id: paying.id, pay_account_id: +(payF.pay_account_id || cash[0]?.id), date: payF.date }), "اتصرفت العمولة")) setPaying(null); }}>
            <p className="text-sm">المبلغ: <b dir="ltr" data-no-tr>{money(paying.amount)}</b></p>
            <Field label="الصرف من"><Select value={payF.pay_account_id} onChange={(e) => setPayF({ ...payF, pay_account_id: e.target.value })}>{cash.map((a) => <option key={a.id} value={a.id}>{a.name} (رصيد {money(a.balance)})</option>)}</Select></Field>
            <Field label="التاريخ"><Input type="date" value={payF.date} onChange={(e) => setPayF({ ...payF, date: e.target.value })} /></Field>
            <Button type="submit" disabled={p.isLoading}><Banknote size={16} />صرف</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
