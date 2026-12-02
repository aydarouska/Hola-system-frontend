"use client";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, SearchInput, Select, Tabs, useCan, useRun , useUrlRecord } from "@/components/ui";
import { ACCOUNT_TYPES, money } from "@/lib/format";

function Ledger({ account, onClose }) {
  const [r, setR] = useState({ from: "", to: "" });
  const { data } = api.useGetLedgerQuery({ id: account?.id, ...r }, { skip: !account });
  return (
    <Modal open={!!account} onClose={onClose} wide title={`دفتر الأستاذ: ${account?.code} - ${account?.name}`}
      exportTitle={`دفتر الأستاذ: ${account?.code} - ${account?.name}`} exportSubtitle={`${r.from ? "من " + r.from : "من البداية"} ${r.to ? "إلى " + r.to : "حتى اليوم"}`}>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="من"><Input type="date" value={r.from} onChange={(e) => setR({ ...r, from: e.target.value })} /></Field>
        <Field label="إلى"><Input type="date" value={r.to} onChange={(e) => setR({ ...r, to: e.target.value })} /></Field>
        </div>
      {data && <table className="mb-3 text-sm"><tbody><tr><td className="pe-3 text-slate-500">رصيد أول المدة</td><td dir="ltr" className="font-bold">{money(data.opening)}</td></tr></tbody></table>}
      <DataTable rows={data?.rows} empty="لا توجد حركات مرحّلة على الحساب في الفترة دي" columns={[
        { key: "date", label: "التاريخ" }, { key: "entry_id", label: "قيد" }, { key: "memo", label: "البيان" },
        { key: "debit", label: "مدين", num: true, render: (x) => (x.debit ? money(x.debit) : "") },
        { key: "credit", label: "دائن", num: true, render: (x) => (x.credit ? money(x.credit) : "") },
        { key: "balance", label: "الرصيد", num: true, render: (x) => <b>{money(x.balance)}</b> },
      ]} />
      {data && <table className="mt-4 ms-auto"><tbody><tr className="font-bold text-navy-900"><td className="pe-3">الرصيد الختامي</td><td dir="ltr">{money(data.closing)}</td></tr></tbody></table>}
    </Modal>
  );
}

export default function AccountsPage() {
  const can = useCan();
  const { data } = api.useGetAccountsQuery();
  const [addAccount, { isLoading }] = api.useAddAccountMutation();
  const run = useRun();
  const [q, setQ] = useState("");
  const [type, setType] = useState("all");
  const [open, setOpen] = useState(false);
  const [ledgerId, openLedger, closeLedger, recHref] = useUrlRecord();
  const ledger = ledgerId ? (data || []).find((a) => a.id === ledgerId) || null : null;
  const [form, setForm] = useState({ code: "", name: "", type: "asset", is_cash: false, cf: "operating", parent_id: "" });

  // الشجرة: ترتيب كل حساب تحت أبوه، ورصيد الحساب الرئيسي = مجموع اللي تحته
  const tree = useMemo(() => {
    if (!data) return null;
    const kids = new Map();
    data.forEach((a) => { const k = a.parent_id || 0; if (!kids.has(k)) kids.set(k, []); kids.get(k).push(a); });
    const out = [];
    const ids = new Set(data.map((a) => a.id));
    const walk = (a, depth) => {
      const children = kids.get(a.id) || [];
      const row = { ...a, depth, parent: children.length > 0 };
      out.push(row);
      children.forEach((c) => walk(c, depth + 1));
      if (row.parent) row.balance = out.filter((x) => x !== row && isUnder(x, a.id)).reduce((t, x) => t + (x.parent ? 0 : x.balance), 0);
    };
    const parentOf = new Map(data.map((a) => [a.id, a.parent_id]));
    const isUnder = (x, pid) => { for (let p = parentOf.get(x.id); p; p = parentOf.get(p)) if (p === pid) return true; return false; };
    data.filter((a) => !a.parent_id || !ids.has(a.parent_id)).forEach((a) => walk(a, 0));
    return out;
  }, [data]);
  const rows = useMemo(() => tree?.filter((a) => (type === "all" || a.type === type) && (a.code + a.name).includes(q.trim())), [tree, q, type]);
  const parents = (data || []).filter((a) => a.type === form.type && !a.is_cash);
  const save = async (e) => {
    e.preventDefault();
    if (await run(addAccount(form), "اتضاف الحساب")) { setOpen(false); setForm({ code: "", name: "", type: "asset", is_cash: false, cf: "operating", parent_id: "" }); }
  };

  return (
    <>
      <Card title="شجرة الحسابات" exportTitle="شجرة الحسابات" actions={can("accounts.manage") && <Button onClick={() => setOpen(true)}><Plus size={16} /> حساب جديد</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <SearchInput value={q} onChange={setQ} placeholder="بحث بالكود أو الاسم..." />
          <Tabs value={type} onChange={setType} tabs={[["all", "الكل"], ...Object.entries(ACCOUNT_TYPES)]} />
        </div>
        <DataTable rows={rows} onRowClick={(a) => !a.parent && openLedger(a.id)} rowHref={(a) => (a.parent ? null : recHref(a.id))} empty="لا توجد حسابات مطابقة" columns={[
          { key: "code", label: "الكود" },
          { key: "name", label: "اسم الحساب", render: (a) => <span style={{ paddingInlineStart: a.depth * 20 }} className={a.parent ? "font-extrabold text-navy-900" : "font-semibold"}>{a.name}</span> },
          { key: "type", label: "النوع", render: (a) => <Badge tone="blue">{ACCOUNT_TYPES[a.type]}</Badge> },
          { key: "cash", label: "", render: (a) => (a.is_cash ? <Badge tone="green">نقدية/بنك</Badge> : a.parent ? <Badge>رئيسي</Badge> : null) },
          { key: "balance", label: "الرصيد", num: true, render: (a) => <b>{money(a.balance)}</b> },
        ]} />
        <p className="mt-3 text-xs text-slate-400">دوس على أي حساب فرعي عشان تفتح دفتر الأستاذ بتاعه. رصيد الحساب الرئيسي = مجموع الحسابات اللي تحته.</p>
      </Card>

      <Ledger account={ledger} onClose={closeLedger} />

      <Modal open={open} onClose={() => setOpen(false)} title="حساب جديد">
        <form onSubmit={save} className="grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <Field label="الكود"><Input dir="ltr" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="1030" /></Field>
            <Field label="النوع">
              <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value, parent_id: "" })}>
                {Object.entries(ACCOUNT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="اسم الحساب"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="تحت الحساب الرئيسي (اختياري)">
            <Select value={form.parent_id} onChange={(e) => setForm({ ...form, parent_id: e.target.value })}>
              <option value="">بدون (حساب رئيسي في أول مستوى)</option>
              {parents.map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
            </Select>
          </Field>
          {form.type === "asset" && (
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={form.is_cash} onChange={(e) => setForm({ ...form, is_cash: e.target.checked })} className="h-4 w-4 accent-royal-600" />
              حساب نقدية أو بنك (يظهر في التحصيل والسداد)
            </label>
          )}
          {form.type !== "equity" && !form.is_cash && (
            <Field label="تصنيفه في قائمة التدفقات النقدية">
              <Select value={form.cf} onChange={(e) => setForm({ ...form, cf: e.target.value })}>
                <option value="operating">أنشطة تشغيلية</option>
                <option value="investing">أنشطة استثمارية (أصول ثابتة واستثمارات)</option>
                <option value="financing">أنشطة تمويلية (قروض وتمويل)</option>
              </Select>
            </Field>
          )}
          <Button type="submit" disabled={isLoading}>حفظ</Button>
        </form>
      </Modal>
    </>
  );
}
