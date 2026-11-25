"use client";
import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Modal, SearchInput, Select, useMe, useRun } from "@/components/ui";

const ROLES = {
  admin: { label: "مدير النظام", tone: "red", desc: "كل الصلاحيات، بما فيها المستخدمين والإعدادات وحدود مديونية المندوبين." },
  accountant: { label: "محاسب", tone: "blue", desc: "كل الشغل المحاسبي والفواتير والتقارير، من غير المستخدمين والإعدادات وحدود المندوبين." },
  viewer: { label: "مشاهد (قراءة فقط)", tone: "gray", desc: "يشوف كل الشاشات والتقارير من غير ما يضيف أو يعدّل أي حاجة." },
  sales_rep: { label: "مندوب مبيعات", tone: "green", rep: "sales", desc: "يعمل فواتير بيع باسمه بس، ويشوف عملاءه وتقرير مديونيته. مبيشوفش التكلفة ولا الحسابات." },
  purchase_rep: { label: "مندوب مشتريات", tone: "amber", rep: "purchase", desc: "يعمل فواتير شراء باسمه بس، ويشوف موردينه وتقرير مديونيته." },
};
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("en-GB", { dateStyle: "short", timeStyle: "short" }) : "لم يدخل بعد");

export default function UsersPage() {
  const { data } = api.useGetUsersQuery();
  const { data: reps = [] } = api.useGetRepsQuery();
  const [addUser, a] = api.useAddUserMutation();
  const [updateUser, u] = api.useUpdateUserMutation();
  const run = useRun();
  const me = useMe();
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);

  const rows = useMemo(() => data?.filter((x) => (x.name + " " + x.email + " " + (x.rep || "")).toLowerCase().includes(q.trim().toLowerCase())), [data, q]);
  const role = form && ROLES[form.role];
  const repOptions = role?.rep ? reps.filter((r) => r.type === role.rep) : [];
  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, rep_id: role.rep ? +form.rep_id || null : null };
    if (form.id && !form.password) delete body.password;
    if (await run(form.id ? updateUser(body) : addUser(body), form.id ? "اتعدّل المستخدم" : "اتضاف المستخدم")) setForm(null);
  };

  return (
    <>
      <Card title="المستخدمون والصلاحيات" actions={<Button onClick={() => setForm({ name: "", email: "", password: "", role: "accountant", rep_id: "", active: true })}><Plus size={16} /> مستخدم جديد</Button>}>
        <div className="mb-4"><SearchInput value={q} onChange={setQ} placeholder="بحث بالاسم أو البريد..." /></div>
        <DataTable rows={rows} empty="لا يوجد مستخدمون مطابقون" columns={[
          { key: "name", label: "الاسم", render: (x) => <span className="font-semibold">{x.name}{x.id === me?.id && <span className="text-xs text-slate-400"> (أنت)</span>}</span> },
          { key: "email", label: "البريد", render: (x) => <span dir="ltr">{x.email}</span> },
          { key: "role", label: "الدور", render: (x) => <Badge tone={ROLES[x.role]?.tone}>{ROLES[x.role]?.label || x.role}</Badge> },
          { key: "rep", label: "المندوب المربوط", render: (x) => x.rep || <span className="text-slate-300">-</span> },
          { key: "last_login", label: "آخر دخول", render: (x) => <span className="text-xs text-slate-500">{fmt(x.last_login)}</span> },
          { key: "active", label: "الحالة", render: (x) => (x.active ? <Badge tone="green">نشط</Badge> : <Badge tone="red">موقوف</Badge>) },
          { key: "edit", label: "", render: (x) => (
            <button onClick={() => setForm({ id: x.id, name: x.name, email: x.email, password: "", role: x.role, rep_id: x.rep_id || "", active: !!x.active })}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer" aria-label="تعديل"><Pencil size={15} /></button>
          ) },
        ]} />
      </Card>

      <Card title="الأدوار">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {Object.entries(ROLES).map(([k, r]) => (
            <div key={k} className="rounded-xl border border-slate-200 p-4">
              <Badge tone={r.tone}>{r.label}</Badge>
              <p className="mt-2 text-sm text-slate-600">{r.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "تعديل مستخدم" : "مستخدم جديد"}>
        {form && (
          <form onSubmit={save} className="grid gap-4">
            <Field label="الاسم"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            <Field label="البريد الإلكتروني (اسم الدخول)"><Input dir="ltr" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label={form.id ? "كلمة مرور جديدة (سيبها فاضية لو مش هتغيّرها)" : "كلمة المرور (8 حروف على الأقل)"}>
              <Input dir="ltr" type="password" autoComplete="new-password" required={!form.id} minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </Field>
            <Field label="الدور">
              <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, rep_id: "" })}>
                {Object.entries(ROLES).map(([k, r]) => <option key={k} value={k}>{r.label}</option>)}
              </Select>
            </Field>
            <p className="-mt-2 text-xs text-slate-500">{role.desc}</p>
            {role.rep && (
              <Field label={`المندوب المربوط (${role.rep === "sales" ? "مبيعات" : "مشتريات"})`}>
                <Select required value={form.rep_id} onChange={(e) => setForm({ ...form, rep_id: e.target.value })}>
                  <option value="">اختار مندوب...</option>
                  {repOptions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </Select>
                {!repOptions.length && <span className="text-xs font-normal text-flag">ضيف المندوب الأول من شاشة المندوبين.</span>}
              </Field>
            )}
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-royal-600" />
              حساب نشط (الموقوف ميقدرش يدخل)
            </label>
            <p className="text-xs text-slate-400">المستخدم الجديد، أو اللي اتغيّرت كلمة مروره، النظام بيطلب منه يغيّرها بعد أول دخول.</p>
            <Button type="submit" disabled={a.isLoading || u.isLoading}>حفظ</Button>
          </form>
        )}
      </Modal>
    </>
  );
}
