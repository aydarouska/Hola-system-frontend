"use client";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, SearchInput, Select, useCan, useRun , useUrlRecord } from "@/components/ui";
import { leafAccounts, money, toCents, today } from "@/lib/format";
import Attachments from "@/components/Attachments";

export default function ExpensesPage() {
  const can = useCan();
  const { data } = api.useGetExpensesQuery();
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const [addExpense, { isLoading }] = api.useAddExpenseMutation();
  const run = useRun();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState(false);
  const [viewId, openView, closeView, recHref] = useUrlRecord();
  const view = viewId ? (data || []).find((x) => x.id === viewId) || null : null;
  const blank = { date: today(), account_id: "", pay_account_id: "", amount: "", memo: "" };
  const [form, setForm] = useState(blank);

  // تكلفة البضاعة المباعة بتتسجل تلقائيًا من فواتير البيع، فمش بتظهر هنا
  const expAcc = leafAccounts(accounts).filter((a) => a.type === "expense" && a.code !== "5000"), cash = accounts.filter((a) => a.is_cash);
  const rows = useMemo(() => data?.filter((x) => (!cat || x.account_id === +cat) && (x.memo + " " + x.date).includes(q.trim())), [data, q, cat]);
  const total = (rows || []).reduce((s, x) => s + x.amount, 0);
  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, amount: toCents(form.amount), account_id: +(form.account_id || expAcc[0]?.id), pay_account_id: +(form.pay_account_id || cash[0]?.id) };
    if (await run(addExpense(body), "اتسجل المصروف واترحّل قيده")) { setOpen(false); setForm(blank); }
  };

  return (
    <>
      <Card title="المصروفات" exportTitle="المصروفات" actions={can("expenses.manage") && <Button onClick={() => setOpen(true)}><Plus size={16} /> مصروف جديد</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="بحث في الوصف أو التاريخ..." />
          <Select value={cat} onChange={(e) => setCat(e.target.value)} className="max-w-56">
            <option value="">كل التصنيفات</option>
            {expAcc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
          <span className="ms-auto rounded-xl bg-flag-50 px-4 py-2 text-sm font-bold text-flag">الإجمالي: <span dir="ltr">{money(total)}</span></span>
        </div>
        <DataTable rows={rows} onRowClick={(x) => openView(x.id)} rowHref={(x) => recHref(x.id)} empty="لا توجد مصروفات مطابقة" columns={[
          { key: "date", label: "التاريخ" }, { key: "memo", label: "الوصف", render: (x) => <span className="font-semibold">{x.memo}</span> },
          { key: "account", label: "التصنيف", render: (x) => <Badge tone="blue">{x.account}</Badge> },
          { key: "pay_account", label: "وسيلة الدفع" }, { key: "entry_id", label: "قيد رقم" },
          { key: "amount", label: "المبلغ", num: true, render: (x) => <b>{money(x.amount)}</b> },
        ]} />
      </Card>

      <Modal open={!!view} onClose={closeView} title={`مصروف: ${view?.memo || ""}`} exportTitle={view ? `إيصال مصروف - ${view.memo}` : null}>
        {view && (
          <div className="grid gap-4">
            <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2"><tbody>
              <tr><td className="font-bold text-slate-500">التاريخ</td><td>{view.date}</td></tr>
              <tr><td className="font-bold text-slate-500">التصنيف</td><td>{view.account}</td></tr>
              <tr><td className="font-bold text-slate-500">وسيلة الدفع</td><td>{view.pay_account}</td></tr>
              <tr><td className="font-bold text-slate-500">المبلغ</td><td dir="ltr" className="text-start font-extrabold">{money(view.amount)}</td></tr>
              <tr><td className="font-bold text-slate-500">رقم القيد</td><td>{view.entry_id}</td></tr>
            </tbody></table>
            <Attachments refType="expense" refId={view.id} canAdd={can("expenses.manage")} />
          </div>
        )}
      </Modal>
      <Modal open={open} onClose={() => setOpen(false)} title="مصروف جديد">
        <form onSubmit={save} className="grid gap-4">
          <Field label="الوصف"><Input required value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} placeholder="مثال: فاتورة كهرباء نوفمبر" /></Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="المبلغ"><Input dir="ltr" type="number" min="0.01" step="0.01" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="التاريخ"><Input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="التصنيف (حساب المصروف)">
              <Select value={form.account_id} onChange={(e) => setForm({ ...form, account_id: e.target.value })}>
                {expAcc.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
            <Field label="وسيلة الدفع">
              <Select value={form.pay_account_id} onChange={(e) => setForm({ ...form, pay_account_id: e.target.value })}>
                {cash.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            </Field>
          </div>
          <p className="text-xs text-slate-400">عايز تصنيف جديد؟ ضيف حساب من نوع "مصروفات" في شجرة الحسابات.</p>
          <Button type="submit" disabled={isLoading}>حفظ</Button>
        </form>
      </Modal>
    </>
  );
}
