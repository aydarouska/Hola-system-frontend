"use client";
import { useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Landmark, Lock, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, Select, useCan, useRun , useUrlRecord } from "@/components/ui";
import { cls, leafAccounts, money, toCents, today } from "@/lib/format";
import Attachments from "@/components/Attachments";

const KIND = { receipt: ["سند قبض", "green"], payment: ["سند صرف", "red"], transfer: ["تحويل", "blue"] };

function VoucherForm({ kind, cash, onDone }) {
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const { data: contacts = [] } = api.useGetContactsQuery();
  const [addVoucher, { isLoading }] = api.useAddVoucherMutation();
  const run = useRun();
  const [f, setF] = useState({ date: today(), cash_account_id: cash[0]?.id || "", mode: "contact", contact_id: "", other_account_id: "", amount: "", memo: "" });
  const set = (p) => setF({ ...f, ...p });
  const parties = contacts.filter((c) => c.type === (kind === "receipt" ? "customer" : "vendor") && c.balance > 0);
  const others = leafAccounts(accounts).filter((a) => !a.is_cash);
  const party = parties.find((c) => c.id === +f.contact_id);
  const save = async (e) => {
    e.preventDefault();
    const body = { kind, date: f.date, cash_account_id: +f.cash_account_id, amount: toCents(f.amount), memo: f.memo };
    if (kind === "transfer") body.other_account_id = +f.other_account_id;
    else if (f.mode === "contact") body.contact_id = +f.contact_id;
    else body.other_account_id = +f.other_account_id;
    if (await run(addVoucher(body), `اتسجل ${KIND[kind][0]} واترحّل قيده`)) onDone();
  };
  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={kind === "receipt" ? "يُقبض في" : kind === "payment" ? "يُصرف من" : "من خزنة / بنك"}>
          <Select required value={f.cash_account_id} onChange={(e) => set({ cash_account_id: e.target.value })}>
            {cash.map((a) => <option key={a.id} value={a.id}>{a.name} (رصيد {money(a.balance)})</option>)}
          </Select>
        </Field>
        <Field label="التاريخ"><Input type="date" required value={f.date} onChange={(e) => set({ date: e.target.value })} /></Field>
      </div>
      {kind === "transfer" ? (
        <Field label="إلى خزنة / بنك">
          <Select required value={f.other_account_id} onChange={(e) => set({ other_account_id: e.target.value })}>
            <option value="">اختار</option>
            {cash.filter((a) => a.id !== +f.cash_account_id).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </Field>
      ) : (
        <>
          <div className="flex gap-2">
            {[["contact", kind === "receipt" ? "من عميل" : "لمورد"], ["account", kind === "receipt" ? "إيراد أو حساب آخر" : "مصروف أو حساب آخر"]].map(([k, l]) => (
              <button type="button" key={k} onClick={() => set({ mode: k })}
                className={cls("flex-1 rounded-lg border px-3 py-2 text-sm font-semibold", f.mode === k ? "border-royal-600 bg-royal-50 text-royal-700" : "border-slate-200 text-slate-600")}>{l}</button>
            ))}
          </div>
          {f.mode === "contact" ? (
            <Field label={kind === "receipt" ? "العميل" : "المورد"}>
              <Select required value={f.contact_id} onChange={(e) => set({ contact_id: e.target.value })}>
                <option value="">اختار</option>
                {parties.map((c) => <option key={c.id} value={c.id}>{c.name} (مستحق {money(c.balance)})</option>)}
              </Select>
              {!parties.length && <span className="text-xs font-normal text-slate-500">مفيش {kind === "receipt" ? "عملاء عليهم" : "موردين ليهم"} مبالغ مستحقة.</span>}
              {party && <span className="text-xs font-normal text-slate-500">المبلغ بيتخصم تلقائيًا من أقدم فواتيره المفتوحة.</span>}
            </Field>
          ) : (
            <Field label="الحساب المقابل">
              <Select required value={f.other_account_id} onChange={(e) => set({ other_account_id: e.target.value })}>
                <option value="">اختار</option>
                {others.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
              </Select>
            </Field>
          )}
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="المبلغ"><Input dir="ltr" type="number" min="0.01" step="0.01" required value={f.amount} placeholder={party ? money(party.balance) : ""} onChange={(e) => set({ amount: e.target.value })} /></Field>
        <Field label="البيان"><Input value={f.memo} onChange={(e) => set({ memo: e.target.value })} placeholder="اختياري" /></Field>
      </div>
      <Button type="submit" disabled={isLoading}>حفظ {KIND[kind][0]}</Button>
    </form>
  );
}

function VoucherView({ id, onClose }) {
  const { data: v } = api.useGetVoucherQuery(id, { skip: !id });
  const ok = v && v.id === id;
  const title = ok ? `${KIND[v.kind][0]} رقم ${v.id}` : "سند";
  return (
    <Modal open={!!id} onClose={onClose} title={title} exportTitle={ok ? title : null}>
      {ok && (
        <div className="grid gap-4">
          <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2.5"><tbody>
            <tr><td className="w-40 font-bold text-slate-500">التاريخ</td><td>{v.date}</td></tr>
            <tr><td className="font-bold text-slate-500">{v.kind === "receipt" ? "استلمنا من" : v.kind === "payment" ? "صرفنا إلى" : "إلى"}</td>
              <td className="font-bold">{v.contact || v.other_account}</td></tr>
            <tr><td className="font-bold text-slate-500">{v.kind === "receipt" ? "في" : "من"}</td><td>{v.cash_account}</td></tr>
            <tr><td className="font-bold text-slate-500">المبلغ</td><td dir="ltr" className="text-start text-lg font-extrabold">{money(v.amount)}</td></tr>
            {v.memo && <tr><td className="font-bold text-slate-500">البيان</td><td>{v.memo}</td></tr>}
            <tr><td className="font-bold text-slate-500">رقم القيد</td><td>{v.entry_id}</td></tr>
            <tr><td className="font-bold text-slate-500">بواسطة</td><td>{v.created_by_name}</td></tr>
          </tbody></table>
          {v.allocations.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-bold text-navy-900">اتخصم من الفواتير:</p>
              <DataTable rows={v.allocations} columns={[{ key: "invoice_id", label: "فاتورة رقم" }, { key: "amount", label: "المبلغ", num: true, render: (a) => money(a.amount) }]} />
            </div>
          )}
          <Attachments refType="voucher" refId={v.id} />
          <div className="mt-10 hidden grid-cols-2 gap-10 text-center text-sm print:grid">
            <p className="border-t border-slate-400 pt-2">توقيع المستلم</p><p className="border-t border-slate-400 pt-2">توقيع المحاسب</p>
          </div>
        </div>
      )}
    </Modal>
  );
}

function CashLedger({ account, onClose }) {
  const [r, setR] = useState({ from: "", to: "" });
  const { data } = api.useGetCashLedgerQuery({ id: account?.id, ...r }, { skip: !account });
  const title = `كشف حركة: ${account?.name || ""}`;
  return (
    <Modal open={!!account} onClose={onClose} wide title={title} exportTitle={title}
      exportSubtitle={`${r.from ? "من " + r.from : "من البداية"} ${r.to ? "إلى " + r.to : "حتى اليوم"}`}>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="من"><Input type="date" value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} /></Field>
        <Field label="إلى"><Input type="date" value={r.to} onChange={(e) => setR({ ...r, to: e.target.value })} /></Field>
      </div>
      {data && <table className="mb-3 text-sm"><tbody><tr><td className="pe-3 text-slate-500">رصيد أول المدة</td><td dir="ltr" className="font-bold">{money(data.opening)}</td></tr></tbody></table>}
      <DataTable rows={data?.rows} empty="لا توجد حركات في الفترة دي" columns={[
        { key: "date", label: "التاريخ" }, { key: "entry_id", label: "قيد" }, { key: "memo", label: "البيان" },
        { key: "debit", label: "وارد", num: true, render: (x) => (x.debit ? money(x.debit) : "") },
        { key: "credit", label: "منصرف", num: true, render: (x) => (x.credit ? money(x.credit) : "") },
        { key: "balance", label: "الرصيد", num: true, render: (x) => <b>{money(x.balance)}</b> },
      ]} />
      {data && <table className="mt-4 ms-auto"><tbody><tr className="font-bold text-navy-900"><td className="pe-3">الرصيد الختامي</td><td dir="ltr">{money(data.closing)}</td></tr></tbody></table>}
    </Modal>
  );
}

function NewCashAccount({ open, onClose }) {
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const [add, { isLoading }] = api.useAddCashAccountMutation();
  const run = useRun();
  const [f, setF] = useState({ code: "", name: "", parent_id: "" });
  const parents = accounts.filter((a) => a.type === "asset" && !a.is_cash);
  const save = async (e) => {
    e.preventDefault();
    if (await run(add(f), "اتضافت الخزنة / البنك")) { setF({ code: "", name: "", parent_id: "" }); onClose(); }
  };
  return (
    <Modal open={open} onClose={onClose} title="خزنة أو حساب بنك جديد">
      <form onSubmit={save} className="grid gap-4">
        <div className="grid grid-cols-2 gap-4">
          <Field label="الكود"><Input dir="ltr" required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="1030" /></Field>
          <Field label="الاسم"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="خزنة الفرع / بنك ..." /></Field>
        </div>
        <Field label="تحت الحساب الرئيسي (اختياري)">
          <Select value={f.parent_id} onChange={(e) => setF({ ...f, parent_id: e.target.value })}>
            <option value="">بدون</option>
            {parents.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
          </Select>
        </Field>
        <Button type="submit" disabled={isLoading}>حفظ</Button>
      </form>
    </Modal>
  );
}

function DailyClose({ cash, onDone }) {
  const [close, { isLoading }] = api.useCloseCashMutation();
  const run = useRun();
  const [f, setF] = useState({ cash_account_id: cash[0]?.id || "", date: today(), counted: "", responsible: "", note: "" });
  const acc = cash.find((a) => a.id === +f.cash_account_id);
  const diff = f.counted === "" || !acc ? null : toCents(f.counted) - acc.balance;
  const save = async (e) => {
    e.preventDefault();
    if (await run(close({ ...f, cash_account_id: +f.cash_account_id, counted: toCents(f.counted) }), diff ? `اتقفلت الخزنة واتسجل ${diff < 0 ? "عجز" : "زيادة"} ${money(Math.abs(diff))}` : "اتقفلت الخزنة ومفيش فروق ✓")) onDone();
  };
  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الخزنة"><Select value={f.cash_account_id} onChange={(e) => setF({ ...f, cash_account_id: e.target.value })}>{cash.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></Field>
        <Field label="اليوم"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="المبلغ اللي اتعد فعلًا"><Input dir="ltr" type="number" min="0" step="0.01" required value={f.counted} onChange={(e) => setF({ ...f, counted: e.target.value })} /></Field>
        <Field label="المسؤول عن الخزنة"><Input value={f.responsible} onChange={(e) => setF({ ...f, responsible: e.target.value })} placeholder="اسم الكاشير / المندوب" /></Field>
      </div>
      {acc && f.date === today() && <p className="rounded-xl bg-slate-50 p-3 text-sm">رصيد البرنامج دلوقتي: <b dir="ltr">{money(acc.balance)}</b>
        {diff !== null && <> · الفرق: <b dir="ltr" className={diff < 0 ? "text-flag" : diff > 0 ? "text-emerald-600" : ""}>{money(diff)}</b> {diff < 0 ? "(عجز)" : diff > 0 ? "(زيادة)" : "✓"}</>}</p>}
      <Field label="ملاحظة"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Button type="submit" disabled={isLoading}>قفل الخزنة</Button>
      <p className="text-xs text-slate-500">لو فيه فرق، بيتسجل قيد تلقائي على حساب "عجز وزيادة الخزينة" باسم المسؤول، والعجز بيظهر في تنبيهات المالك.</p>
    </form>
  );
}

export default function TreasuryPage() {
  const can = useCan();
  const [filter, setFilter] = useState(null);
  const { data } = api.useGetTreasuryQuery(filter);
  const [form, setForm] = useState(null);
  const [view, setView, closeView, recHref] = useUrlRecord();
  const [ledger, setLedger] = useState(null);
  const [newAcc, setNewAcc] = useState(false);
  const [closing, setClosing] = useState(false);
  const { data: closings } = api.useGetClosingsQuery();
  const cash = data?.accounts || [];
  const total = cash.reduce((s, a) => s + a.balance, 0);
  const manage = can("treasury.manage");

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-navy-900 p-5 text-white shadow-sm">
          <p className="text-sm text-royal-100/80">إجمالي النقدية في الخزن والبنوك</p>
          <p dir="ltr" className="mt-1 text-end text-2xl font-extrabold tabular-nums">{money(total)}</p>
        </div>
        {cash.map((a) => (
          <button key={a.id} onClick={() => setLedger(a)} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 text-start shadow-sm transition hover:border-royal-500">
            <p className="flex items-center gap-2 truncate text-sm font-semibold text-slate-600"><Landmark size={16} className="shrink-0 text-royal-600" /> {a.name}</p>
            <p dir="ltr" className={cls("mt-1 text-end text-xl font-extrabold tabular-nums", a.balance < 0 ? "text-flag" : "text-navy-900")}>{money(a.balance)}</p>
            <p className="text-xs text-slate-400">دوس لكشف الحركة</p>
          </button>
        ))}
      </div>

      <Card title="السندات" exportTitle="سندات الخزينة" actions={manage && (
        <>
          <Button onClick={() => setForm("receipt")}><ArrowDownLeft size={16} /> سند قبض</Button>
          <Button variant="danger" onClick={() => setForm("payment")}><ArrowUpRight size={16} /> سند صرف</Button>
          <Button variant="ghost" onClick={() => setForm("transfer")}><ArrowLeftRight size={16} /> تحويل</Button>
          <Button variant="outline" onClick={() => setClosing(true)}><Lock size={16} /> قفل يومي</Button>
          <Button variant="outline" onClick={() => setNewAcc(true)}><Plus size={16} /> خزنة / بنك</Button>
        </>
      )}>
        <div className="mb-4 max-w-xs">
          <Select value={filter || ""} onChange={(e) => setFilter(e.target.value ? +e.target.value : null)}>
            <option value="">كل الخزن والبنوك</option>
            {cash.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </Select>
        </div>
        <DataTable rows={data?.vouchers} onRowClick={(v) => setView(v.id)} rowHref={(v) => recHref(v.id)} empty="لا توجد سندات لسه" columns={[
          { key: "id", label: "#" }, { key: "date", label: "التاريخ" },
          { key: "kind", label: "النوع", render: (v) => <Badge tone={KIND[v.kind][1]}>{KIND[v.kind][0]}</Badge> },
          { key: "cash_account", label: "الخزنة / البنك" },
          { key: "party", label: "الطرف", render: (v) => v.kind === "transfer" ? `إلى ${v.other_account}` : (v.contact || v.other_account) },
          { key: "memo", label: "البيان", render: (v) => v.memo || "" },
          { key: "amount", label: "المبلغ", num: true, render: (v) => <b className={v.kind === "payment" ? "text-flag" : ""}>{money(v.amount)}</b> },
          { key: "user", label: "بواسطة", render: (v) => v.created_by_name || "" },
        ]} />
        <p className="mt-3 text-xs text-slate-400">التحصيل والسداد من شاشة الفواتير والمصروفات بيظهروا في كشف حركة كل خزنة.</p>
      </Card>

      <Card title="القفل اليومي للخزن" exportTitle="القفل اليومي للخزن">
        <DataTable rows={closings} empty="لسه مفيش قفل يومي. اقفل كل خزنة آخر اليوم بالمبلغ الفعلي اللي فيها." columns={[
          { key: "date", label: "اليوم" }, { key: "cash_account", label: "الخزنة" }, { key: "responsible", label: "المسؤول", render: (k) => k.responsible || "-" },
          { key: "system_balance", label: "رصيد البرنامج", num: true, render: (k) => money(k.system_balance) },
          { key: "counted", label: "الفعلي", num: true, render: (k) => money(k.counted) },
          { key: "difference", label: "الفرق", num: true, render: (k) => <b className={k.difference < 0 ? "text-flag" : k.difference > 0 ? "text-emerald-600" : ""}>{k.difference ? money(k.difference) : "✓"}</b> },
          { key: "by", label: "قفلها", render: (k) => k.created_by_name || "" },
        ]} />
      </Card>
      <Modal open={closing} onClose={() => setClosing(false)} title="قفل الخزنة اليومي">{closing && <DailyClose cash={cash} onDone={() => setClosing(false)} />}</Modal>
      <Modal open={!!form} onClose={() => setForm(null)} title={form ? (form === "transfer" ? "تحويل بين الخزن والبنوك" : KIND[form][0]) : ""}>
        {form && (cash.length ? <VoucherForm kind={form} cash={cash} onDone={() => setForm(null)} /> : <p className="text-sm">ضيف خزنة أو بنك الأول.</p>)}
      </Modal>
      <VoucherView id={view} onClose={closeView} />
      <CashLedger account={ledger} onClose={() => setLedger(null)} />
      <NewCashAccount open={newAcc} onClose={() => setNewAcc(false)} />
    </>
  );
}
