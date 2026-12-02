"use client";
import { useMemo, useState } from "react";
import { Pencil, Plus, Building2, Phone, Mail, Check, X, Users as UsersIcon, Briefcase } from "lucide-react";
import { countryName, flag } from "@/lib/countries";
import { getLang } from "@/lib/i18n";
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
  const [rejectSignup] = api.useRejectSignupMutation();
  const run = useRun();
  const me = useMe();
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);

  const pending = (data || []).filter((x) => x.signup && !x.active);
  const rows = useMemo(() => data?.filter((x) => !(x.signup && !x.active)).filter((x) => (x.name + " " + x.email + " " + (x.rep || "")).toLowerCase().includes(q.trim().toLowerCase())), [data, q]);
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
      {pending.length > 0 && (
        <Card title={`طلبات تسجيل جديدة (${pending.length})`}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {pending.map((x) => (
              <div key={x.id} className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50/60 to-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-navy-900" data-no-tr>{x.name}</div>
                    {x.job_title && <div className="truncate text-xs text-slate-500" data-no-tr>{x.job_title}</div>}
                  </div>
                  <Badge tone="amber">في انتظار الموافقة</Badge>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                  <li className="flex items-center gap-2"><Building2 size={15} className="shrink-0 text-slate-400" /><b className="truncate text-slate-800" data-no-tr>{x.company_name}</b></li>
                  {x.country && <li className="flex items-center gap-2" data-no-tr><span className="w-[15px] text-center">{flag(x.country)}</span>{countryName(x.country, getLang())}</li>}
                  <li className="flex items-center gap-2"><Mail size={15} className="shrink-0 text-slate-400" /><span dir="ltr" className="truncate" data-no-tr>{x.email}</span></li>
                  {x.phone && <li className="flex items-center gap-2"><Phone size={15} className="shrink-0 text-slate-400" /><span dir="ltr" data-no-tr>{x.phone}</span></li>}
                  {(x.industry || x.company_size) && <li className="flex items-center gap-2"><Briefcase size={15} className="shrink-0 text-slate-400" /><span>{x.industry}</span>{x.company_size && <span className="text-xs text-slate-400"><UsersIcon size={12} className="inline" /> <span data-no-tr>{x.company_size}</span></span>}</li>}
                </ul>
                <div className="mt-2 text-xs text-slate-400">{fmt(x.created_at)}</div>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => setForm({ id: x.id, name: x.name, email: x.email, password: "", role: "accountant", rep_id: "", active: true })}><Check size={14} />موافقة وتحديد الدور</Button>
                  <Button size="sm" variant="danger" onClick={() => confirm("رفض الطلب ومسحه؟") && run(rejectSignup(x.id), "اترفض الطلب")}><X size={14} />رفض</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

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
