"use client";
import { useState } from "react";
import { Play, Plus, Trash2 } from "lucide-react";
import { useDispatch } from "react-redux";
import { api, toast } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, Select, useCan, useRun } from "@/components/ui";
import { leafAccounts, money, toCents, today } from "@/lib/format";

function RecurringForm({ item, onDone }) {
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const [save, { isLoading }] = api.useSaveRecurringMutation();
  const run = useRun();
  const leaves = leafAccounts(accounts);
  const [f, setF] = useState(item?.id ? { ...item, active: !!item.active, end_date: item.end_date || "" }
    : { name: "", memo: "", day: "1", next_date: today().slice(0, 8) + "01", end_date: "", active: true });
  const [lines, setLines] = useState(item?.id ? JSON.parse(item.lines).map((l) => ({ account_id: String(l.account_id), debit: l.debit ? String(l.debit / 100) : "", credit: l.credit ? String(l.credit / 100) : "" }))
    : [{ account_id: "", debit: "", credit: "" }, { account_id: "", debit: "", credit: "" }]);
  const set = (i, p) => setLines(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));
  const dr = lines.reduce((s, l) => s + toCents(l.debit), 0), cr = lines.reduce((s, l) => s + toCents(l.credit), 0);
  const submit = async (e) => {
    e.preventDefault();
    const body = { ...f, id: item?.id, day: parseInt(f.day), end_date: f.end_date || null,
      lines: lines.filter((l) => l.account_id).map((l) => ({ account_id: +l.account_id, debit: toCents(l.debit), credit: toCents(l.credit) })) };
    if (await run(save(body), "اتحفظ القيد المتكرر")) onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="إيجار المحل" /></Field>
        <Field label="بيان القيد"><Input value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} placeholder="إيجار شهري" /></Field>
        <Field label="يتسجل يوم كام في الشهر"><Input dir="ltr" type="number" min="1" max="31" required value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} /></Field>
        <Field label="أول تنفيذ"><Input type="date" required value={f.next_date} onChange={(e) => setF({ ...f, next_date: e.target.value })} /></Field>
        <Field label="ينتهي في (اختياري)"><Input type="date" value={f.end_date} onChange={(e) => setF({ ...f, end_date: e.target.value })} /></Field>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="h-4 w-4 accent-royal-600" /> شغال</label>
      </div>
      <table className="w-full text-sm">
        <thead><tr className="text-slate-500"><th className="pb-2 text-start">الحساب</th><th className="w-32 pb-2 text-start">مدين</th><th className="w-32 pb-2 text-start">دائن</th><th className="w-8" /></tr></thead>
        <tbody>{lines.map((l, i) => (
          <tr key={i}>
            <td className="py-1 pe-2"><Select value={l.account_id} onChange={(e) => set(i, { account_id: e.target.value })}><option value="">اختار حساب...</option>
              {leaves.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}</Select></td>
            <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" value={l.debit} onChange={(e) => set(i, { debit: e.target.value, credit: e.target.value ? "" : l.credit })} /></td>
            <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" value={l.credit} onChange={(e) => set(i, { credit: e.target.value, debit: e.target.value ? "" : l.debit })} /></td>
            <td>{lines.length > 2 && <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-flag cursor-pointer"><Trash2 size={16} /></button>}</td>
          </tr>
        ))}</tbody>
      </table>
      <div className="flex items-center gap-3 text-sm">
        <Button type="button" variant="ghost" onClick={() => setLines([...lines, { account_id: "", debit: "", credit: "" }])}><Plus size={16} /> سطر</Button>
        <span className={dr === cr && dr ? "text-emerald-600" : "text-flag"}>مدين {money(dr)} · دائن {money(cr)} {dr === cr && dr ? "✓ متوازن" : "غير متوازن"}</span>
      </div>
      <Button type="submit" disabled={isLoading || dr !== cr || !dr}>حفظ</Button>
    </form>
  );
}

export default function RecurringPage() {
  const can = useCan();
  const { data } = api.useGetRecurringQuery();
  const [runNow, r] = api.useRunRecurringMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const [item, setItem] = useState(null);
  return (
    <Card title="القيود المتكررة" exportTitle="القيود المتكررة" actions={can("entries.manage") && (
      <>
        <Button variant="outline" disabled={r.isLoading} onClick={async () => { const x = await run(runNow()); if (x) dispatch(toast(x.created ? `اتسجل ${x.created} قيد` : "مفيش قيود مستحقة دلوقتي")); }}><Play size={16} /> تسجيل المستحق دلوقتي</Button>
        <Button onClick={() => setItem({})}><Plus size={16} /> قيد متكرر جديد</Button>
      </>
    )}>
      <DataTable rows={data} onRowClick={can("entries.manage") ? setItem : undefined} empty="مفيش قيود متكررة. ضيف الإيجار أو الاشتراكات أو الإهلاك عشان يتسجلوا لوحدهم كل شهر." columns={[
        { key: "name", label: "الاسم", render: (x) => <b>{x.name}</b> }, { key: "day", label: "يوم التنفيذ", render: (x) => `يوم ${x.day} من كل شهر` },
        { key: "amount", label: "المبلغ", num: true, render: (x) => money(JSON.parse(x.lines).reduce((s, l) => s + (l.debit || 0), 0)) },
        { key: "next_date", label: "التنفيذ الجاي" }, { key: "runs", label: "اتسجل", num: true, render: (x) => `${x.runs} مرة` },
        { key: "status", label: "الحالة", render: (x) => (x.last_error ? <Badge tone="red" title={x.last_error}>فشل: {x.last_error.slice(0, 40)}</Badge> : x.active ? <Badge tone="green">شغال</Badge> : <Badge>متوقف</Badge>) },
      ]} />
      <p className="mt-3 text-xs text-slate-400">البرنامج بيسجل القيود المستحقة تلقائيًا كل كام ساعة وهو شغال، ولو كان مقفول كذا شهر بيسجلهم كلهم أول ما يشتغل.</p>
      <Modal open={!!item} onClose={() => setItem(null)} wide title={item?.id ? `تعديل: ${item.name}` : "قيد متكرر جديد"}>{item && <RecurringForm item={item} onDone={() => setItem(null)} />}</Modal>
    </Card>
  );
}
