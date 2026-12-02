"use client";
import { useMemo, useState } from "react";
import { Building2, CheckCircle2, PauseCircle, Users, Clock, Pencil, Phone, Mail, CalendarClock, Plus, Copy, KeyRound, Link2, LogIn, Trash2, AlertTriangle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { api, toast, enterCompany } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, SearchInput, Select, useRun } from "@/components/ui";
import { COUNTRIES, countryName, dialOf, flag } from "@/lib/countries";
import { getLang } from "@/lib/i18n";
import { cls } from "@/lib/format";

const PLANS = { trial: ["تجريبي", "gray"], basic: ["أساسي", "blue"], pro: ["احترافي", "green"], enterprise: ["مؤسسات", "amber"], owner: ["المالك", "red"] };
const day = (iso) => (iso ? iso.slice(0, 10) : "");
const left = (exp) => (exp ? Math.ceil((Date.parse(exp) - Date.now()) / 864e5) : null);

function Kpi({ icon: Icon, label, value, tone }) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span className={cls("grid h-10 w-10 place-items-center rounded-xl transition group-hover:scale-110", tone)}><Icon size={19} /></span>
      </div>
      <div className="mt-2 text-3xl font-extrabold text-navy-900" data-no-tr>{value}</div>
    </div>
  );
}

export default function PlatformPage() {
  const { data } = api.useGetTenantsQuery();
  const [update, { isLoading }] = api.useUpdateTenantMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState(null);
  const [create, { isLoading: creating }] = api.useCreateTenantMutation();
  const [nc, setNc] = useState(null);      // نموذج شركة جديدة
  const [made, setMade] = useState(null);  // بيانات الدخول بعد الإنشاء
  const router = useRouter();
  const [enter] = api.useEnterTenantMutation();
  const [access] = api.useTenantAccessMutation();
  const [del, { isLoading: deleting }] = api.useDeleteTenantMutation();
  const [acc, setAcc] = useState(null);    // بيانات دخول شركة موجودة
  const [dl, setDl] = useState(null);      // حذف شركة: { id, name, confirm }

  const rows = useMemo(() => (data || []).filter((t) =>
    (status === "all" || t.status === status) &&
    `${t.name} ${t.owner_email || ""} ${t.phone || ""}`.toLowerCase().includes(q.trim().toLowerCase())), [data, q, status]);
  if (!data) return <Loading />;
  const active = data.filter((t) => t.status === "active").length;
  const soon = data.filter((t) => { const d = left(t.expires_at); return d !== null && d >= 0 && d <= 14; }).length;
  const users = data.reduce((s, t) => s + (t.users || 0), 0);

  const save = async (e) => {
    e.preventDefault();
    if (await run(update({ id: form.id, status: form.status, plan: form.plan, expires_at: form.expires_at || null, note: form.note }), "اتحفظت بيانات الشركة")) setForm(null);
  };
  const NEW = { company_name: "", country: "EG", name: "", email: "", phone: "", plan: "trial", expires_at: "", password: "" };
  const submitNew = async (e) => {
    e.preventDefault();
    const phone = nc.phone.trim() ? `${dialOf(nc.country)} ${nc.phone.trim().replace(/^0+/, "")}` : "";
    const r = await run(create({ ...nc, phone, lang: getLang() }), "اتعملت الشركة");
    if (r) { setMade({ ...r, company: nc.company_name, link: window.location.origin }); setNc(null); }
  };
  const credsText = made ? `Hola System\n${made.link}\nالبريد: ${made.email}\nكلمة المرور: ${made.password}` : "";
  const goIn = async (t) => {
    const r = await run(enter({ id: t.id }));
    if (r?.token) { dispatch(enterCompany(r)); router.push("/"); }
  };
  const openAccess = async (t) => {
    const r = await run(access({ id: t.id }));
    if (r) setAcc({ id: t.id, company: r.company, email: r.email, password: null, link: window.location.origin });
  };
  const newPass = async () => {
    const r = await run(access({ id: acc.id, new_password: true }), "اتعملت كلمة مرور جديدة");
    if (r) setAcc({ ...acc, password: r.password });
  };
  const accText = acc ? `Hola System\n${acc.link}\nالبريد: ${acc.email}${acc.password ? `\nكلمة المرور: ${acc.password}` : ""}` : "";
  const doDelete = async (e) => {
    e.preventDefault();
    if (await run(del({ id: dl.id, confirm: dl.confirm }), dl.id === 1 ? "اتمسحت بيانات شركتك، واتعملت نسخة احتياطية قبل المسح" : "اتحذفت الشركة")) setDl(null);
  };
  const toggle = (t) => run(update({ id: t.id, status: t.status === "active" ? "suspended" : "active" }), t.status === "active" ? "اتوقفت الشركة" : "اتفعّلت الشركة");

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Building2} label="كل الشركات" value={data.length} tone="bg-royal-50 text-royal-600" />
        <Kpi icon={CheckCircle2} label="شركات نشطة" value={active} tone="bg-emerald-50 text-emerald-600" />
        <Kpi icon={Users} label="إجمالي المستخدمين" value={users} tone="bg-amber-50 text-amber-600" />
        <Kpi icon={CalendarClock} label="اشتراكات تنتهي خلال 14 يوم" value={soon} tone="bg-flag-50 text-flag" />
      </div>

      <Card title="الشركات المشتركة" actions={<Button onClick={() => setNc(NEW)}><Plus size={16} />إنشاء شركة</Button>}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="min-w-64 flex-1"><SearchInput value={q} onChange={setQ} placeholder="بحث باسم الشركة أو البريد أو الموبايل..." /></div>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="!w-auto">
            <option value="all">كل الحالات</option><option value="active">نشطة</option><option value="suspended">موقوفة</option>
          </Select>
        </div>
        <DataTable rows={rows} empty="مفيش شركات مطابقة" columns={[
          { key: "name", label: "الشركة", render: (t) => (
            <div className="min-w-0">
              <div className="font-bold text-navy-900"><span data-no-tr>{t.name}</span>{t.id === 1 && <span className="text-xs text-slate-400"> (شركتك)</span>}</div>
              <div className="text-xs text-slate-400"><span>رقم</span> <span data-no-tr>{t.id}</span> · <span>قاعدة البيانات:</span> <span dir="ltr" className="font-mono" data-no-tr>{t.db_name}</span></div>
              {t.industry && <div className="text-xs text-slate-400">{t.industry}</div>}
            </div>
          ) },
          { key: "owner", label: "صاحب الحساب", render: (t) => (
            <div className="text-xs text-slate-600">
              {t.owner_email && <div className="flex items-center gap-1" dir="ltr" data-no-tr><Mail size={12} className="text-slate-400" />{t.owner_email}</div>}
              {t.phone && <div className="flex items-center gap-1" dir="ltr" data-no-tr><Phone size={12} className="text-slate-400" />{t.phone}</div>}
            </div>
          ) },
          { key: "country", label: "الدولة", render: (t) => (t.country ? <span data-no-tr>{flag(t.country)} {countryName(t.country, getLang())}</span> : <span className="text-slate-300">-</span>) },
          { key: "users", label: "المستخدمون", render: (t) => <span data-no-tr>{t.users}</span> },
          { key: "plan", label: "الخطة", render: (t) => <Badge tone={PLANS[t.plan]?.[1]}>{PLANS[t.plan]?.[0] || t.plan}</Badge> },
          { key: "exp", label: "ينتهي في", render: (t) => {
            const d = left(t.expires_at);
            if (d === null) return <span className="text-xs text-slate-400">مفتوح</span>;
            return <span className={cls("text-xs font-semibold", d < 0 ? "text-flag" : d <= 14 ? "text-amber-600" : "text-slate-600")}><span data-no-tr>{day(t.expires_at)}</span>{d < 0 && <> · <span>منتهي</span></>}</span>;
          } },
          { key: "created", label: "تاريخ التسجيل", render: (t) => <span className="text-xs text-slate-500" data-no-tr>{day(t.created_at)}</span> },
          { key: "status", label: "الحالة", render: (t) => (t.status === "active" ? <Badge tone="green">نشطة</Badge> : <Badge tone="red">موقوفة</Badge>) },
          { key: "act", label: "", render: (t) => {
            const ib = "rounded-lg p-1.5 text-slate-400 cursor-pointer";
            return (
              <div className="flex flex-wrap items-center gap-1">
                {t.status === "active" && (
                  <button onClick={() => (t.id === 1 ? (localStorage.setItem("hola_own_company", "1"), router.push("/")) : goIn(t))} className="flex items-center gap-1 rounded-lg bg-royal-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-royal-700 cursor-pointer"><LogIn size={14} />دخول للشركة</button>
                )}
                {(
                  <button onClick={() => openAccess(t)} title="اللينك وبيانات الدخول" className={cls(ib, "hover:bg-royal-50 hover:text-royal-600")}><Link2 size={16} /></button>
                )}
                <button onClick={() => setForm({ id: t.id, name: t.name, status: t.status, plan: t.plan, expires_at: day(t.expires_at), note: t.note || "" })} title="تعديل الاشتراك"
                  className={cls(ib, "hover:bg-royal-50 hover:text-royal-600")}><Pencil size={15} /></button>
                {(
                  <button onClick={() => toggle(t)} title={t.status === "active" ? "إيقاف" : "تفعيل"}
                    className={cls("rounded-lg p-1.5 cursor-pointer", t.status === "active" ? "text-slate-400 hover:bg-flag-50 hover:text-flag" : "text-emerald-500 hover:bg-emerald-50")}>
                    {t.status === "active" ? <PauseCircle size={16} /> : <CheckCircle2 size={16} />}
                  </button>
                )}
                {(
                  <button onClick={() => setDl({ id: t.id, name: t.name, confirm: "" })} title="حذف الشركة" className={cls(ib, "hover:bg-flag-50 hover:text-flag")}><Trash2 size={15} /></button>
                )}
              </div>
            );
          } },
        ]} />
      </Card>

      <Modal open={!!nc} onClose={() => setNc(null)} title="إنشاء شركة جديدة" wide>
        {nc && (
          <form onSubmit={submitNew} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="اسم الشركة أو المؤسسة *"><Input required autoFocus value={nc.company_name} onChange={(e) => setNc({ ...nc, company_name: e.target.value })} /></Field>
              <Field label="الدولة *">
                <Select data-no-tr value={nc.country} onChange={(e) => setNc({ ...nc, country: e.target.value })}>
                  {COUNTRIES.map(([c]) => <option key={c} value={c}>{flag(c)} {countryName(c, getLang())}</option>)}
                </Select>
              </Field>
              <Field label="اسم مدير الشركة *"><Input required value={nc.name} onChange={(e) => setNc({ ...nc, name: e.target.value })} /></Field>
              <Field label="بريد مدير الشركة *"><Input required type="email" dir="ltr" value={nc.email} onChange={(e) => setNc({ ...nc, email: e.target.value })} placeholder="name@company.com" /></Field>
              <Field label="رقم الموبايل">
                <div className="flex" dir="ltr">
                  <span className="grid shrink-0 place-items-center whitespace-nowrap rounded-s-lg border border-e-0 border-slate-300 bg-slate-50 px-3 text-sm font-semibold text-slate-600" data-no-tr>{flag(nc.country)} {dialOf(nc.country)}</span>
                  <Input dir="ltr" type="tel" value={nc.phone} onChange={(e) => setNc({ ...nc, phone: e.target.value })} className="rounded-s-none" />
                </div>
              </Field>
              <Field label="كلمة المرور (فاضي = تتولّد تلقائي)"><Input dir="ltr" value={nc.password} minLength={8} onChange={(e) => setNc({ ...nc, password: e.target.value })} /></Field>
              <Field label="الخطة">
                <Select value={nc.plan} onChange={(e) => setNc({ ...nc, plan: e.target.value })}>
                  {Object.entries(PLANS).filter(([k]) => k !== "owner").map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </Field>
              <Field label="تاريخ انتهاء الاشتراك (فاضي = مفتوح)"><Input type="date" value={nc.expires_at} onChange={(e) => setNc({ ...nc, expires_at: e.target.value })} /></Field>
            </div>
            <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><KeyRound size={14} className="mt-0.5 shrink-0" />هتتعمل للشركة قاعدة بيانات لوحدها بشجرة حسابات جاهزة وعملة دولتها، ومدير الشركة هيُطلب منه يغيّر كلمة المرور أول ما يدخل.</p>
            <Button type="submit" disabled={creating}>{creating ? "جاري تجهيز الشركة..." : "إنشاء الشركة"}</Button>
          </form>
        )}
      </Modal>

      <Modal open={!!made} onClose={() => setMade(null)} title="الشركة جاهزة">
        {made && (
          <div className="grid gap-4">
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-700">
              <CheckCircle2 size={22} className="shrink-0" />
              <div><div className="font-bold" data-no-tr>{made.company}</div><div className="text-xs">ابعت البيانات دي لمدير الشركة</div></div>
            </div>
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
              {[[Link2, "اللينك", made.link], [Mail, "البريد الإلكتروني", made.email], [KeyRound, "كلمة المرور", made.password]].map(([Ic, l, v]) => (
                <div key={l} className="flex items-center gap-3 px-4 py-3">
                  <Ic size={16} className="shrink-0 text-slate-400" />
                  <span className="w-28 shrink-0 text-slate-500">{l}</span>
                  <b className="min-w-0 flex-1 truncate font-mono text-navy-900" dir="ltr" data-no-tr>{v}</b>
                  <button onClick={() => navigator.clipboard?.writeText(v)} aria-label="نسخ" className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer"><Copy size={15} /></button>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">كلمة المرور دي مش هتظهر تاني، فانسخها دلوقتي. أول ما مدير الشركة يدخل هيُطلب منه يغيّرها.</p>
            <div className="flex gap-2">
              <Button className="flex-1" onClick={() => { navigator.clipboard?.writeText(credsText); dispatch(toast("اتنسخت بيانات الدخول")); }}><Copy size={16} />نسخ كل البيانات</Button>
              <Button variant="outline" onClick={() => setMade(null)}>تم</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!acc} onClose={() => setAcc(null)} title={acc ? `بيانات دخول: ${acc.company}` : ""}>
        {acc && (
          <div className="grid gap-4">
            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
              {[[Link2, "اللينك", acc.link], [Mail, "البريد الإلكتروني", acc.email], ...(acc.password ? [[KeyRound, "كلمة المرور الجديدة", acc.password]] : [])].map(([Ic, l, v]) => (
                <div key={l} className="flex items-center gap-3 px-4 py-3">
                  <Ic size={16} className="shrink-0 text-slate-400" />
                  <span className="w-28 shrink-0 text-slate-500">{l}</span>
                  <b className="min-w-0 flex-1 truncate font-mono text-navy-900" dir="ltr" data-no-tr>{v}</b>
                  <button onClick={() => { navigator.clipboard?.writeText(v); dispatch(toast("اتنسخ")); }} aria-label="نسخ" className="rounded-lg p-1.5 text-slate-400 hover:bg-royal-50 hover:text-royal-600 cursor-pointer"><Copy size={15} /></button>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">كلمة المرور الحالية متشفرة ومحدش يقدر يشوفها. لو العميل نسيها أو عايز تبعتها له تاني، اعمل كلمة مرور جديدة (القديمة هتتلغي، وهيُطلب منه يغيّرها أول دخول).</p>
            <div className="flex flex-wrap gap-2">
              <Button className="flex-1" onClick={() => { navigator.clipboard?.writeText(accText); dispatch(toast("اتنسخت بيانات الدخول")); }}><Copy size={16} />نسخ الكل</Button>
              {acc.id !== 1 && <Button variant="outline" onClick={newPass}><KeyRound size={16} />كلمة مرور جديدة</Button>}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!dl} onClose={() => setDl(null)} title={dl?.id === 1 ? "مسح بيانات شركتك" : "حذف شركة نهائيًا"}>
        {dl && (
          <form onSubmit={doDelete} className="grid gap-4">
            <div className="flex items-start gap-3 rounded-2xl bg-flag-50 p-4 text-sm text-flag">
              <AlertTriangle size={20} className="mt-0.5 shrink-0" />
              {dl.id === 1
                ? <p>هتتمسح كل بيانات شركتك <b data-no-tr>{dl.name}</b> (قيود، فواتير، عملاء، أصناف، موظفين، والمستخدمين التانيين). حسابك إنت وشجرة الحسابات والإعدادات بيفضلوا، لأن حسابك هو اللي بيدير المنصة. البرنامج بيعمل نسخة احتياطية قبل المسح.</p>
                : <p>هتتحذف شركة <b data-no-tr>{dl.name}</b> بكل بياناتها (قيود، فواتير، عملاء، مستخدمين). الحذف نهائي ومفيش رجوع.</p>}
            </div>
            <Field label="اكتب اسم الشركة بالظبط للتأكيد"><Input autoFocus value={dl.confirm} onChange={(e) => setDl({ ...dl, confirm: e.target.value })} placeholder={dl.name} /></Field>
            <Button type="submit" variant="danger" disabled={deleting || dl.confirm.trim() !== dl.name.trim()}>{deleting ? "جاري الحذف..." : dl.id === 1 ? "مسح كل البيانات" : "حذف الشركة نهائيًا"}</Button>
          </form>
        )}
      </Modal>

      <Modal open={!!form} onClose={() => setForm(null)} title={form ? `اشتراك: ${form.name}` : ""}>
        {form && (
          <form onSubmit={save} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="الخطة">
                <Select value={form.plan} onChange={(e) => setForm({ ...form, plan: e.target.value })} disabled={form.id === 1}>
                  {Object.entries(PLANS).filter(([k]) => k !== "owner" || form.id === 1).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
                </Select>
              </Field>
              <Field label="الحالة">
                <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">نشطة</option><option value="suspended">موقوفة</option>
                </Select>
              </Field>
            </div>
            <Field label="تاريخ انتهاء الاشتراك (فاضي = مفتوح)">
              <Input type="date" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
            </Field>
            <Field label="ملاحظات داخلية">
              <Input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="مثال: دفع سنوي - تحويل بنكي" />
            </Field>
            <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><Clock size={14} className="mt-0.5 shrink-0" />لما الاشتراك ينتهي أو الشركة تتوقف، مستخدمينها مش هيقدروا يدخلوا لحد ما تفعّلها تاني. بياناتهم بتفضل محفوظة زي ما هي.</p>
            <Button type="submit" disabled={isLoading}>حفظ</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
