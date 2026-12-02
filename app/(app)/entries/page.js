"use client";
import { useMemo, useState } from "react";
import { Copy, Plus, Trash2, Undo2 } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, SearchInput, Select, Tabs, useCan, useRun , useUrlRecord } from "@/components/ui";
import { cls, leafAccounts, money, toCents, today } from "@/lib/format";
import Attachments from "@/components/Attachments";

const statusBadge = (e) =>
  e.reversed_by ? <Badge tone="red">معكوس</Badge> : <Badge tone={e.status === "posted" ? "green" : "amber"}>{e.status === "posted" ? "مرحّل" : "مسودة"}</Badge>;
const blank = () => ({ account_id: "", debit: "", credit: "" });

// initial: قيد موجود بيتكرر (نفس السطور والبيان، والتاريخ النهارده، وكله قابل للتعديل)
const fromEntry = (e) => ({ memo: e.memo, lines: e.lines.map((l) => ({ account_id: String(l.account_id), debit: l.debit ? String(l.debit / 100) : "", credit: l.credit ? String(l.credit / 100) : "" })) });

function EntryForm({ onDone, initial }) {
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const [addEntry, a] = api.useAddEntryMutation();
  const [postEntry, p] = api.usePostEntryMutation();
  const run = useRun();
  const [head, setHead] = useState({ date: today(), memo: initial?.memo || "" });
  const [lines, setLines] = useState(initial?.lines?.length ? initial.lines : [blank(), blank()]);
  const set = (i, k, v) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v, ...(k === "debit" && v ? { credit: "" } : {}), ...(k === "credit" && v ? { debit: "" } : {}) } : l)));

  const dr = lines.reduce((s, l) => s + toCents(l.debit), 0), cr = lines.reduce((s, l) => s + toCents(l.credit), 0);
  const balanced = dr === cr && dr > 0;
  const save = async (post) => {
    const body = { ...head, lines: lines.filter((l) => l.account_id && (l.debit || l.credit)).map((l) => ({ account_id: +l.account_id, debit: toCents(l.debit), credit: toCents(l.credit) })) };
    const r = await run(addEntry(body), post ? null : "اتحفظ القيد كمسودة");
    if (!r) return;
    if (post && !(await run(postEntry(r.id), "اتحفظ القيد واترحّل"))) return;
    onDone();
  };

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="التاريخ"><Input type="date" value={head.date} onChange={(e) => setHead({ ...head, date: e.target.value })} /></Field>
        <Field label="البيان" className="sm:col-span-2"><Input value={head.memo} onChange={(e) => setHead({ ...head, memo: e.target.value })} placeholder="مثال: سداد فاتورة كهرباء" /></Field>
      </div>
      <table className="w-full text-sm">
        <thead><tr className="text-slate-500"><th className="pb-2 text-start font-semibold">الحساب</th><th className="w-32 pb-2 text-start font-semibold">مدين</th><th className="w-32 pb-2 text-start font-semibold">دائن</th><th className="w-8" /></tr></thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td className="py-1 pe-2">
                <Select value={l.account_id} onChange={(e) => set(i, "account_id", e.target.value)}>
                  <option value="">اختار حساب...</option>
                  {leafAccounts(accounts).map((x) => <option key={x.id} value={x.id}>{x.code} - {x.name}</option>)}
                </Select>
              </td>
              <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" placeholder="0.00" value={l.debit} onChange={(e) => set(i, "debit", e.target.value)} /></td>
              <td className="py-1 pe-2"><Input dir="ltr" type="number" min="0" step="0.01" placeholder="0.00" value={l.credit} onChange={(e) => set(i, "credit", e.target.value)} /></td>
              <td>{lines.length > 2 && <button onClick={() => setLines(lines.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-flag cursor-pointer" aria-label="حذف السطر"><Trash2 size={16} /></button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold">
        <span>المدين: <span dir="ltr">{money(dr)}</span></span>
        <span>الدائن: <span dir="ltr">{money(cr)}</span></span>
        <span className={cls("ms-auto", balanced ? "text-emerald-600" : "text-flag")}>
          {balanced ? "القيد متوازن ✓" : dr || cr ? `غير متوازن، الفرق ${money(Math.abs(dr - cr))}` : "اكتب المبالغ"}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => setLines([...lines, blank()])}><Plus size={16} /> سطر</Button>
        <span className="flex-1" />
        <Button variant="outline" disabled={!balanced || a.isLoading} onClick={() => save(false)}>حفظ كمسودة</Button>
        <Button disabled={!balanced || a.isLoading || p.isLoading} onClick={() => save(true)}>حفظ وترحيل</Button>
      </div>
    </div>
  );
}

function EntryDetail({ id, onClose, onCopy }) {
  const can = useCan();
  const { data: e } = api.useGetEntryQuery(id, { skip: !id });
  const [postEntry] = api.usePostEntryMutation();
  const [reverseEntry] = api.useReverseEntryMutation();
  const [deleteEntry] = api.useDeleteEntryMutation();
  const run = useRun();
  const act = async (promise, msg) => { if (await run(promise, msg)) onClose(); };
  return (
    <Modal open={!!id} onClose={onClose} wide title={`قيد رقم ${id}`} exportTitle={`قيد يومية رقم ${id}`}>
      {!e || e.id !== id ? <Loading /> : (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-600">
            <span>التاريخ: <b>{e.date}</b></span><span>بواسطة: <b>{e.user}</b></span>{statusBadge(e)}
            {e.reversed_by && <span>معكوس بالقيد رقم <b>{e.reversed_by}</b></span>}
          </div>
          <p className="rounded-xl bg-slate-50 px-4 py-3 font-semibold">{e.memo}</p>
          <DataTable rows={e.lines} columns={[
            { key: "acc", label: "الحساب", render: (l) => `${l.code} - ${l.name}` },
            { key: "debit", label: "مدين", num: true, render: (l) => (l.debit ? money(l.debit) : "") },
            { key: "credit", label: "دائن", num: true, render: (l) => (l.credit ? money(l.credit) : "") },
          ]} />
          <Attachments refType="entry" refId={e.id} />
          <div className="flex flex-wrap justify-end gap-2">
            {can("entries.manage") && <Button variant="outline" onClick={() => { onClose(); onCopy(fromEntry(e)); }}><Copy size={16} /> تكرار القيد</Button>}
            {e.status === "draft" && can("entries.manage") && <>
              <Button variant="danger" onClick={() => act(deleteEntry(id), "اتحذفت المسودة")}><Trash2 size={16} /> حذف المسودة</Button>
              <Button onClick={() => act(postEntry(id), "تم ترحيل القيد")}>ترحيل</Button>
            </>}
            {e.status === "posted" && !e.reversed_by && !e.linked && can("entries.manage") && (
              <Button variant="danger" onClick={() => act(reverseEntry(id), "تم إنشاء قيد عكسي")}><Undo2 size={16} /> عكس القيد</Button>
            )}
            {e.linked && <p className="text-xs text-slate-400">القيد ده اتولّد تلقائيًا من فاتورة أو سداد أو مصروف.</p>}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function EntriesPage() {
  const can = useCan();
  const { data } = api.useGetEntriesQuery();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState(false); // false = مقفول، true = قيد جديد فاضي، كائن = تكرار قيد
  const [detail, openDetail, closeDetail, recHref] = useUrlRecord();
  const [loadEntry] = api.useLazyGetEntryQuery();
  const run = useRun();
  const copy = async (id) => { const e = await run(loadEntry(id)); if (e) setOpen(fromEntry(e)); };
  const rows = useMemo(() => data?.filter((e) => (status === "all" || e.status === status) && (e.memo + " " + e.id + " " + e.date).includes(q.trim())), [data, q, status]);

  return (
    <>
      <Card title="القيود اليومية" exportTitle="القيود اليومية" actions={can("entries.manage") && <Button onClick={() => setOpen(true)}><Plus size={16} /> قيد جديد</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="بحث في البيان أو الرقم أو التاريخ..." />
          <Tabs value={status} onChange={setStatus} tabs={[["all", "الكل"], ["posted", "مرحّل"], ["draft", "مسودة"]]} />
        </div>
        <DataTable rows={rows} onRowClick={(e) => openDetail(e.id)} rowHref={(e) => recHref(e.id)} empty="لا توجد قيود مطابقة" columns={[
          { key: "id", label: "#" }, { key: "date", label: "التاريخ" }, { key: "memo", label: "البيان" },
          { key: "user", label: "المستخدم" },
          { key: "total", label: "المبلغ", num: true, render: (e) => <b>{money(e.total)}</b> },
          { key: "status", label: "الحالة", render: statusBadge },
          ...(can("entries.manage") ? [{ key: "copy", label: "", render: (e) => (
            <button onClick={(ev) => { ev.stopPropagation(); copy(e.id); }} title="تكرار القيد ده"
              className="no-print rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer" aria-label="تكرار القيد"><Copy size={16} /></button>
          ) }] : []),
        ]} />
      </Card>
      <Modal open={!!open} onClose={() => setOpen(false)} wide title={open && open !== true ? "تكرار قيد (عدّل اللي محتاجه واحفظ)" : "قيد يومية جديد"}>
        {open && <EntryForm initial={open === true ? null : open} onDone={() => setOpen(false)} />}
      </Modal>
      <EntryDetail id={detail} onClose={closeDetail} onCopy={setOpen} />
    </>
  );
}
