"use client";
import { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import {
  Camera, Trash2, Mail, Phone, BriefcaseBusiness, ShieldCheck, CalendarDays, LogIn, KeyRound, MonitorSmartphone,
  Smartphone, Monitor, LogOut, NotebookPen, Receipt, Wallet, Activity, Check, Languages, UserRound, Eye, EyeOff,
} from "lucide-react";
import { api, signOut } from "@/store/store";
import { Badge, Button, Card, Empty, Field, Input, Loading, Select, useRun } from "@/components/ui";
import UserAvatar from "@/components/UserAvatar";
import LangPicker from "@/components/LangPicker";
import { cls } from "@/lib/format";
import { LANGS, getLang, setLang } from "@/lib/i18n";

const fmt = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d) ? "—" : d.toLocaleString(getLang() === "ar" ? "ar-EG" : getLang(), { dateStyle: "medium", timeStyle: "short" });
};
const ago = (iso) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
  if (!(m >= 0)) return "";
  if (m < 1) return "الآن";
  if (m < 60) return `منذ ${m} دقيقة`;
  if (m < 1440) return `منذ ${Math.round(m / 60)} ساعة`;
  return `منذ ${Math.round(m / 1440)} يوم`;
};
function device(ua = "") {
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\//.test(ua) ? "Opera" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "متصفح";
  const os = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Mac OS/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "";
  return { label: os ? `${browser} · ${os}` : browser, mobile: /Android|iPhone|iPad|Mobile/.test(ua) };
}
const VERB = { POST: "إضافة", PUT: "تعديل", PATCH: "تعديل", DELETE: "حذف" };
const NOUN = [
  [/\/me\/profile/, "الملف الشخصي"], [/\/me\/password/, "كلمة المرور"], [/\/me\/avatar/, "الصورة الشخصية"], [/\/me\/sessions/, "الجلسات"],
  [/\/logout/, "تسجيل الخروج"], [/\/post\b/, "ترحيل"], [/\/reverse/, "عكس قيد"], [/\/return/, "مرتجع"],
  [/\/invoices/, "فاتورة"], [/\/entries/, "قيد يومية"], [/\/expenses/, "مصروف"], [/\/vouchers|\/treasury/, "سند خزينة"],
  [/\/accounts/, "حساب"], [/\/contacts/, "جهة اتصال"], [/\/products/, "صنف"], [/\/users/, "مستخدم"], [/\/settings/, "الإعدادات"],
  [/\/payroll/, "مسير مرتبات"], [/\/employees/, "موظف"], [/\/advances/, "سلفة"], [/\/quotes/, "عرض سعر"], [/\/recurring/, "قيد متكرر"],
  [/\/attachments/, "مرفق"], [/\/import/, "استيراد"], [/\/backup/, "نسخة احتياطية"], [/\/approvals/, "طلب اعتماد"],
  [/\/stock-counts/, "جرد مخزون"], [/\/cash-closings/, "إقفال خزينة"], [/\/reps/, "مندوب"],
];
const describe = (row) => {
  const n = NOUN.find(([re]) => re.test(row.path));
  if (n && ["الجلسات", "تسجيل الخروج", "ترحيل", "عكس قيد"].includes(n[1])) return [null, n[1]];
  return [VERB[row.method] || row.method, n ? n[1] : row.path.replace(/^\/api/, "")];
};

// تصغير الصورة في المتصفح قبل الرفع (مربع 256 بكسل)
function shrink(file) {
  return new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => {
      const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
      const k = Math.max(S / img.width, S / img.height), w = img.width * k, h = img.height * k;
      c.getContext("2d").drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
      URL.revokeObjectURL(img.src); ok(c.toDataURL("image/jpeg", 0.88));
    };
    img.onerror = () => fail(new Error("bad"));
    img.src = URL.createObjectURL(file);
  });
}

function Stat({ icon: Icon, label, value, tone }) {
  return (
    <div className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span className={cls("grid h-9 w-9 place-items-center rounded-xl transition group-hover:scale-110", tone)}><Icon size={18} /></span>
      </div>
      <div className="mt-2 text-2xl font-extrabold text-navy-900" data-no-tr>{value ?? "—"}</div>
    </div>
  );
}
function Row({ icon: Icon, label, value, ltr }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Icon size={17} /></span>
      <div className="min-w-0">
        <div className="text-xs text-slate-400">{label}</div>
        <div className="truncate font-semibold text-slate-700" dir={ltr ? "ltr" : undefined} data-no-tr={ltr || undefined}>{value || "—"}</div>
      </div>
    </div>
  );
}
function PwInput({ value, onChange, auto }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input dir="ltr" type={show ? "text" : "password"} autoComplete={auto} required value={value} onChange={onChange} className="pe-10" />
      <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 end-0 grid w-10 place-items-center text-slate-400 hover:text-royal-600 cursor-pointer" aria-label="إظهار">
        {show ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}
function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++; if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return [["ضعيفة جدًا", "bg-flag"], ["ضعيفة", "bg-flag"], ["متوسطة", "bg-amber-500"], ["جيدة", "bg-royal-500"], ["قوية", "bg-emerald-500"], ["قوية جدًا", "bg-emerald-600"]][s].concat(s);
}

const TABS = [["overview", "نظرة عامة", UserRound], ["info", "البيانات الشخصية", BriefcaseBusiness], ["security", "الأمان وتسجيل الدخول", ShieldCheck], ["activity", "سجل النشاط", Activity], ["prefs", "التفضيلات", Languages]];

export default function ProfilePage() {
  const dispatch = useDispatch();
  const run = useRun();
  const { data: me } = api.useGetMeQuery();
  const { data: act } = api.useGetMyActivityQuery();
  const { data: sessions } = api.useGetSessionsQuery();
  const [updateProfile, { isLoading: saving }] = api.useUpdateProfileMutation();
  const [setAvatar, { isLoading: upl }] = api.useSetAvatarMutation();
  const [changePassword, { isLoading: pwSaving }] = api.useChangePasswordMutation();
  const [revoke] = api.useRevokeSessionMutation();
  const [revokeOthers] = api.useRevokeOtherSessionsMutation();
  const [tab, setTab] = useState("overview");
  const [f, setF] = useState(null);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const fileRef = useRef(null);

  useEffect(() => { if (me && !f) setF({ name: me.name, email: me.email, phone: me.phone, job_title: me.job_title, password: "" }); }, [me, f]);
  useEffect(() => { const h = location.hash.slice(1); if (TABS.some(([k]) => k === h)) setTab(h); }, []);
  const go = (k) => { setTab(k); history.replaceState(null, "", `#${k}`); };

  if (!me || !f) return <Loading />;
  const emailChanged = f.email.trim().toLowerCase() !== me.email;
  const dirty = f.name !== me.name || emailChanged || f.phone !== me.phone || f.job_title !== me.job_title;
  const parts = [me.name, me.email, me.phone, me.job_title, me.has_avatar];
  const done = Math.round((parts.filter(Boolean).length / parts.length) * 100);
  const [sLabel, sColor, sScore] = strength(pw.next);

  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!/^image\//.test(file.type)) return run(Promise.reject({ data: { error: "اختار ملف صورة" } }));
    try { await run(setAvatar(await shrink(file)), "اتحدّثت الصورة الشخصية"); }
    catch { run(Promise.reject({ data: { error: "مش قادر أقرأ الصورة دي" } })); }
  };
  const saveInfo = async (e) => {
    e.preventDefault();
    if (await run(updateProfile(f), "اتحفظت بياناتك")) setF({ ...f, email: f.email.trim().toLowerCase(), password: "" });
  };
  const savePw = async (e) => {
    e.preventDefault(); setPwErr("");
    if (pw.next.length < 8) return setPwErr("كلمة المرور الجديدة لازم تكون 8 حروف على الأقل");
    if (pw.next !== pw.confirm) return setPwErr("تأكيد كلمة المرور مش مطابق");
    if (await run(changePassword({ current: pw.current, next: pw.next }), "اتغيّرت كلمة المرور")) setPw({ current: "", next: "", confirm: "" });
  };
  const others = (sessions || []).filter((s) => !s.current).length;

  return (
    <div className="space-y-6">
      {/* الغلاف والهوية */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-40 overflow-hidden bg-gradient-to-l from-navy-900 via-royal-700 to-navy-900">
          <svg className="absolute bottom-0 h-24 w-full" viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#d92d3a" fillOpacity=".55" d="M0,64 C240,120 480,8 720,56 C960,104 1200,24 1440,64 V120 H0Z" />
            <path fill="#3b6cf0" fillOpacity=".55" d="M0,88 C300,40 600,120 900,80 C1140,48 1300,96 1440,84 V120 H0Z" />
          </svg>
          <div className="absolute -top-16 end-10 h-56 w-56 rounded-full bg-flag/30 blur-3xl" />
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 px-6 pb-5">
          <div className="-mt-14 flex flex-wrap items-end gap-4">
            <div className="group relative">
              <UserAvatar me={me} size={112} ring />
              <button onClick={() => fileRef.current?.click()} disabled={upl} title="تغيير الصورة"
                className="absolute inset-0 grid place-items-center rounded-full bg-navy-900/55 text-white opacity-0 transition group-hover:opacity-100 cursor-pointer">
                {upl ? <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Camera size={26} />}
              </button>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
            </div>
            <div className="pb-1">
              <h2 className="text-2xl font-extrabold text-navy-900">{me.name}</h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                {me.job_title && <span>{me.job_title}</span>}
                <Badge tone="blue">{me.roleLabel}</Badge>
                {me.rep && <Badge tone="gray">{me.rep.name}</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 pb-1">
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Camera size={16} />تغيير الصورة</Button>
            {me.has_avatar && <Button variant="danger" onClick={() => run(setAvatar(null), "اتشالت الصورة")}><Trash2 size={16} />حذف الصورة</Button>}
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4">
          {TABS.map(([k, label, Icon]) => (
            <button key={k} onClick={() => go(k)}
              className={cls("flex shrink-0 items-center gap-2 border-b-2 px-4 py-3.5 text-sm font-semibold transition cursor-pointer",
                tab === k ? "border-royal-600 text-royal-700" : "border-transparent text-slate-500 hover:text-navy-900")}>
              <Icon size={16} />{label}
            </button>
          ))}
        </div>
      </div>

      {tab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Stat icon={NotebookPen} label="قيود سجلتها" value={act?.stats.entries} tone="bg-royal-50 text-royal-600" />
              <Stat icon={Receipt} label="فواتير سجلتها" value={act?.stats.invoices} tone="bg-emerald-50 text-emerald-600" />
              <Stat icon={Wallet} label="مصروفات سجلتها" value={act?.stats.expenses} tone="bg-amber-50 text-amber-600" />
              <Stat icon={Activity} label="عمليات آخر 30 يوم" value={act?.stats.actions30} tone="bg-flag-50 text-flag" />
            </div>
            <Card title="آخر نشاط" actions={<Button size="sm" variant="ghost" onClick={() => go("activity")}>عرض الكل</Button>}>
              <Timeline rows={(act?.log || []).slice(0, 6)} />
            </Card>
          </div>
          <div className="space-y-6">
            <Card title="اكتمال الملف الشخصي">
              <div className="flex items-center justify-between text-sm"><span className="text-slate-500">نسبة الاكتمال</span><b className="text-navy-900" data-no-tr>{done}%</b></div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-l from-flag to-royal-600 transition-all duration-700" style={{ width: `${done}%` }} /></div>
              <ul className="mt-4 space-y-2 text-sm">
                {[["الصورة الشخصية", me.has_avatar], ["رقم الموبايل", me.phone], ["المسمى الوظيفي", me.job_title]].map(([l, ok]) => (
                  <li key={l} className="flex items-center gap-2">
                    <span className={cls("grid h-5 w-5 place-items-center rounded-full", ok ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-300")}><Check size={13} /></span>
                    <span className={ok ? "text-slate-700" : "text-slate-400"}>{l}</span>
                  </li>
                ))}
              </ul>
              {done < 100 && <Button size="sm" variant="ghost" className="mt-4 w-full" onClick={() => go("info")}>كمّل بياناتك</Button>}
            </Card>
            <Card title="معلومات الحساب">
              <div className="divide-y divide-slate-100">
                <Row icon={Mail} label="البريد الإلكتروني" value={me.email} ltr />
                <Row icon={Phone} label="رقم الموبايل" value={me.phone} ltr />
                {me.created_at && <Row icon={CalendarDays} label="عضو منذ" value={fmt(me.created_at)} />}
                <Row icon={LogIn} label="آخر تسجيل دخول" value={fmt(me.last_login)} />
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "info" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card title="البيانات الشخصية" className="lg:col-span-2">
            <form onSubmit={saveInfo} className="grid gap-4 sm:grid-cols-2">
              <Field label="الاسم بالكامل"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
              <Field label="المسمى الوظيفي"><Input value={f.job_title} placeholder="مثال: محاسب أول" onChange={(e) => setF({ ...f, job_title: e.target.value })} /></Field>
              <Field label="البريد الإلكتروني"><Input type="email" dir="ltr" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
              <Field label="رقم الموبايل"><Input dir="ltr" value={f.phone} placeholder="+20 100 000 0000" onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
              {emailChanged && (
                <Field label="كلمة المرور الحالية (مطلوبة لتغيير البريد)" className="sm:col-span-2">
                  <PwInput value={f.password} auto="current-password" onChange={(e) => setF({ ...f, password: e.target.value })} />
                </Field>
              )}
              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={!dirty || saving}>{saving ? "جاري الحفظ..." : "حفظ التغييرات"}</Button>
                <Button type="button" variant="outline" disabled={!dirty} onClick={() => setF({ name: me.name, email: me.email, phone: me.phone, job_title: me.job_title, password: "" })}>تراجع</Button>
              </div>
            </form>
          </Card>
          <Card title="الدور والصلاحيات">
            <div className="flex items-center gap-3">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-royal-50 text-royal-600"><ShieldCheck size={20} /></span>
              <div><div className="font-bold text-navy-900">{me.roleLabel}</div><div className="text-xs text-slate-400">الدور بيحدده مدير النظام</div></div>
            </div>
            <p className="mt-4 text-sm text-slate-500">عدد الصلاحيات المتاحة لك: <b className="text-navy-900" data-no-tr>{me.permissions.length}</b></p>
            {me.rep && <p className="mt-2 text-sm text-slate-500">مربوط بالمندوب: <b className="text-navy-900">{me.rep.name}</b></p>}
          </Card>
        </div>
      )}

      {tab === "security" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="تغيير كلمة المرور">
            <form onSubmit={savePw} className="grid gap-4">
              <Field label="كلمة المرور الحالية"><PwInput auto="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} /></Field>
              <Field label="كلمة المرور الجديدة">
                <PwInput auto="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                {pw.next && (
                  <div className="mt-2">
                    <div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={cls("h-1.5 flex-1 rounded-full", i <= sScore ? sColor : "bg-slate-200")} />)}</div>
                    <p className="mt-1 text-xs text-slate-500">قوة كلمة المرور: <b>{sLabel}</b></p>
                  </div>
                )}
              </Field>
              <Field label="تأكيد كلمة المرور الجديدة"><PwInput auto="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></Field>
              {pwErr && <p className="rounded-lg bg-flag-50 px-3 py-2 text-sm font-semibold text-flag">{pwErr}</p>}
              <p className="text-xs text-slate-400">بعد التغيير، أي جهاز تاني داخل بحسابك هيتطلب منه يسجّل دخول من جديد.</p>
              <Button type="submit" disabled={pwSaving}><KeyRound size={16} />حفظ كلمة المرور</Button>
            </form>
          </Card>
          <Card title="الأجهزة والجلسات النشطة" actions={others > 0 && <Button size="sm" variant="danger" onClick={() => run(revokeOthers(), "اتقفلت كل الجلسات التانية")}>خروج من كل الأجهزة التانية</Button>}>
            {!sessions ? <Loading /> : (
              <ul className="divide-y divide-slate-100">
                {sessions.map((s) => { const d = device(s.ua); const Ic = d.mobile ? Smartphone : s.ua ? Monitor : MonitorSmartphone; return (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <span className={cls("grid h-10 w-10 shrink-0 place-items-center rounded-xl", s.current ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500")}><Ic size={19} /></span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-700">
                        <span data-no-tr={s.ua ? true : undefined}>{s.ua ? d.label : "جهاز غير معروف"}</span>
                        {s.current && <Badge tone="green">الجهاز ده</Badge>}
                      </div>
                      <div className="text-xs text-slate-400"><span>{ago(s.created_at)}</span>{s.ip && <> · <span dir="ltr" data-no-tr>{s.ip}</span></>}</div>
                    </div>
                    {s.current
                      ? <Button size="sm" variant="outline" onClick={() => dispatch(signOut())}><LogOut size={14} />خروج</Button>
                      : <Button size="sm" variant="danger" onClick={() => run(revoke(s.id), "اتقفلت الجلسة")}>إنهاء</Button>}
                  </li>
                ); })}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === "activity" && (
        <Card title="سجل النشاط (آخر 40 عملية)">
          {!act ? <Loading /> : <Timeline rows={act.log} />}
        </Card>
      )}

      {tab === "prefs" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="اللغة">
            <Field label="لغة الواجهة على الجهاز ده">
              <LangPicker variant="field" />
            </Field>
            <p className="mt-3 text-xs text-slate-400">اللغة بتتحفظ على الجهاز ده بس. اللغة الافتراضية للشركة بتتحدد من الإعدادات.</p>
          </Card>
          <Card title="الجلسة">
            <p className="text-sm text-slate-500">تسجيل الدخول بيفضل شغال 30 يوم على نفس الجهاز، وبعدها هيطلب منك تدخل تاني.</p>
            <Button variant="danger" className="mt-4" onClick={() => dispatch(signOut())}><LogOut size={16} />تسجيل الخروج</Button>
          </Card>
        </div>
      )}
    </div>
  );
}

function Timeline({ rows }) {
  if (!rows.length) return <Empty text="لسه مفيش نشاط مسجل" />;
  return (
    <ol className="relative space-y-1 ps-6 before:absolute before:inset-y-2 before:start-2 before:w-px before:bg-slate-200">
      {rows.map((r, i) => {
        const [verb, noun] = describe(r); const ok = r.status < 400;
        return (
          <li key={i} className="relative rounded-xl px-3 py-2.5 transition hover:bg-slate-50">
            <span className={cls("absolute -start-[1.15rem] top-4 h-3 w-3 rounded-full ring-4 ring-white", ok ? "bg-royal-600" : "bg-flag")} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-semibold text-slate-700">
                {verb && <span>{verb}</span>}{verb && " "}<span>{noun}</span>
                {!ok && <Badge tone="red">فشلت</Badge>}
              </div>
              <span className="text-xs text-slate-400" title={fmt(r.at)}>{ago(r.at)}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
