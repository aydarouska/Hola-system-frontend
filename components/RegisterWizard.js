"use client";
import { useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Eye, EyeOff, UserRound, Building2, ClipboardCheck } from "lucide-react";
import { useDispatch } from "react-redux";
import { api, signIn } from "@/store/store";
import { Button, Field, Input, Select } from "@/components/ui";
import { COUNTRIES, countryName, dialOf, flag } from "@/lib/countries";
import { getLang, getDir } from "@/lib/i18n";
import { cls } from "@/lib/format";

const INDUSTRIES = ["تجارة وتجزئة", "توزيع وجملة", "صناعة وإنتاج", "مقاولات وإنشاءات", "خدمات", "مطاعم وكافيهات", "صحة وعيادات", "تعليم وتدريب", "نقل ولوجستيات", "عقارات", "تقنية وبرمجيات", "أخرى"];
const SIZES = ["1 - 5", "6 - 20", "21 - 50", "51 - 200", "+200"];
const STEPS = [["الحساب", UserRound], ["الشركة", Building2], ["المراجعة", ClipboardCheck]];
const EMPTY = { name: "", email: "", password: "", confirm: "", company_name: "", country: "EG", phone: "", job_title: "", industry: "", company_size: "", terms: false };

function strength(pw) {
  let s = 0;
  if (pw.length >= 8) s++; if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export default function RegisterWizard({ onLogin }) {
  const dispatch = useDispatch();
  const [register, { isLoading }] = api.useRegisterMutation();
  const [f, setF] = useState(EMPTY);
  const [step, setStep] = useState(0);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const [show, setShow] = useState(false);
  const lang = getLang();
  const countries = useMemo(() => COUNTRIES.map(([c, d]) => [c, d, countryName(c, lang)]), [lang]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const dial = dialOf(f.country);
  const fullPhone = `${dial} ${f.phone.replace(/^\+?\d{1,3}\s/, "").replace(/^0+/, "")}`.trim();
  const sc = strength(f.password);
  const Back = getDir() === "rtl" ? ChevronRight : ChevronLeft, Next = getDir() === "rtl" ? ChevronLeft : ChevronRight;

  const check = (s) => {
    if (s === 0) {
      if (!f.name.trim()) return "اكتب اسمك";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) return "اكتب بريد إلكتروني صحيح";
      if (f.password.length < 8) return "كلمة المرور لازم تكون 8 حروف على الأقل";
      if (f.password !== f.confirm) return "تأكيد كلمة المرور مش مطابق";
    }
    if (s === 1) {
      if (!f.company_name.trim()) return "اكتب اسم الشركة أو المؤسسة";
      if (!/^[\d\s-]{6,}$/.test(f.phone.trim())) return "اكتب رقم موبايل صحيح";
    }
    if (s === 2 && !f.terms) return "لازم توافق على شروط الاستخدام وسياسة الخصوصية";
    return "";
  };
  const next = async (e) => {
    e.preventDefault();
    const m = check(step); setErr(m);
    if (m) return;
    if (step < 2) return setStep(step + 1);
    try {
      // الشركة بتتجهز فورًا بقاعدة بيانات لوحدها، والمسجّل بيدخل على طول كمدير نظام
      dispatch(signIn(await register({ ...f, phone: fullPhone, email: f.email.trim(), lang }).unwrap()));
      setDone(true);
    } catch (x) {
      setErr(x?.data?.error || (x?.status === "FETCH_ERROR" || x?.status >= 500 ? "مش قادر أوصل للسيرفر. اتأكد إن الـ Backend شغال ومربوط بالفرونت" : "حصل خطأ. جرّب تاني"));
    }
  };

  const card = "w-full max-w-lg rounded-3xl bg-white p-8 text-slate-800 shadow-2xl shadow-black/40 ring-1 ring-white/40 transition duration-300 hover:shadow-[0_30px_80px_-15px_rgba(0,0,0,.55)]";
  if (done) return (
    <div className={cls(card, "text-center")}>
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50"><Check size={32} /></span>
      <h1 className="mt-5 text-2xl font-extrabold text-navy-900">تم إنشاء حساب شركتك</h1>
      <p className="mt-2 text-sm text-slate-500">جاري تجهيز لوحة التحكم...</p>
      <div className="mt-5 rounded-2xl bg-slate-50 p-4 text-start text-sm">
        <div className="flex justify-between gap-3"><span className="text-slate-500">الشركة</span><b data-no-tr>{f.company_name}</b></div>
        <div className="mt-2 flex justify-between gap-3"><span className="text-slate-500">البريد الإلكتروني</span><b dir="ltr" data-no-tr>{f.email}</b></div>
      </div>
      <Button className="mt-6 w-full" onClick={onLogin}>رجوع لتسجيل الدخول</Button>
    </div>
  );

  return (
    <form onSubmit={next} className={card} noValidate>
      <div className="h-1.5 w-20 rounded-full bg-gradient-to-l from-flag to-royal-600" />
      <h1 className="mt-5 text-2xl font-extrabold text-navy-900">إنشاء حساب جديد</h1>
      <p className="mt-1 text-sm text-slate-500">3 خطوات بسيطة، وشركتك تتجهز فورًا بحسابات وبيانات خاصة بيها</p>

      {/* مؤشر الخطوات */}
      <ol className="mt-6 flex items-center">
        {STEPS.map(([label, Icon], i) => (
          <li key={label} className={cls("flex items-center", i < 2 && "flex-1")}>
            <button type="button" disabled={i > step} onClick={() => { setErr(""); setStep(i); }} className="flex items-center gap-2 disabled:cursor-default cursor-pointer">
              <span className={cls("grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition duration-300",
                i < step ? "bg-emerald-500 text-white" : i === step ? "bg-gradient-to-br from-royal-600 to-flag text-white shadow-lg shadow-royal-600/30 scale-110" : "bg-slate-100 text-slate-400")}>
                {i < step ? <Check size={16} /> : <Icon size={16} />}
              </span>
              <span className={cls("text-sm font-semibold max-sm:hidden", i === step ? "text-navy-900" : "text-slate-400")}>{label}</span>
            </button>
            {i < 2 && <span className={cls("mx-3 h-0.5 flex-1 rounded-full transition-colors duration-500", i < step ? "bg-emerald-400" : "bg-slate-200")} />}
          </li>
        ))}
      </ol>

      <div key={step} className="mt-6 grid gap-4" style={{ animation: "pop .25s ease-out" }}>
        {step === 0 && (<>
          <Field label="الاسم بالكامل *"><Input autoFocus value={f.name} onChange={set("name")} autoComplete="name" /></Field>
          <Field label="البريد الإلكتروني للعمل *"><Input type="email" dir="ltr" value={f.email} onChange={set("email")} autoComplete="email" placeholder="name@company.com" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="كلمة المرور *">
              <div className="relative">
                <Input dir="ltr" type={show ? "text" : "password"} value={f.password} onChange={set("password")} autoComplete="new-password" className="pe-10" />
                <button type="button" onClick={() => setShow(!show)} aria-label="إظهار" className="absolute inset-y-0 end-0 grid w-10 place-items-center text-slate-400 hover:text-royal-600 cursor-pointer">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </div>
            </Field>
            <Field label="تأكيد كلمة المرور *"><Input dir="ltr" type={show ? "text" : "password"} value={f.confirm} onChange={set("confirm")} autoComplete="new-password" /></Field>
          </div>
          {f.password && (
            <div>
              <div className="flex gap-1">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={cls("h-1.5 flex-1 rounded-full transition", i <= sc ? (sc < 2 ? "bg-flag" : sc < 4 ? "bg-amber-500" : "bg-emerald-500") : "bg-slate-200")} />)}</div>
              <p className="mt-1 text-xs text-slate-500">استخدم 8 حروف على الأقل، ويفضل أرقام ورموز وحروف كبيرة وصغيرة.</p>
            </div>
          )}
        </>)}

        {step === 1 && (<>
          <Field label="اسم الشركة أو المؤسسة *"><Input autoFocus value={f.company_name} onChange={set("company_name")} autoComplete="organization" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="الدولة *">
              <Select data-no-tr value={f.country} onChange={set("country")}>
                {countries.map(([c, , n]) => <option key={c} value={c}>{flag(c)} {n}</option>)}
              </Select>
            </Field>
            <Field label="رقم الموبايل *">
              <div className="flex" dir="ltr">
                <span className="grid shrink-0 place-items-center whitespace-nowrap rounded-s-lg border border-e-0 border-slate-300 bg-slate-50 px-3 text-sm font-semibold text-slate-600" data-no-tr>{flag(f.country)} {dial}</span>
                <Input dir="ltr" type="tel" value={f.phone} onChange={set("phone")} autoComplete="tel-national" placeholder="1001234567" className="rounded-s-none" />
              </div>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="المجال / النشاط">
              <Select value={f.industry} onChange={set("industry")}>
                <option value="">اختار</option>
                {INDUSTRIES.map((x) => <option key={x} value={x}>{x}</option>)}
              </Select>
            </Field>
            <Field label="عدد الموظفين">
              <Select value={f.company_size} onChange={set("company_size")}>
                <option value="">اختار</option>
                {SIZES.map((x) => <option key={x} value={x} data-no-tr>{x}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="المسمى الوظيفي"><Input value={f.job_title} onChange={set("job_title")} placeholder="مثال: محاسب أول" autoComplete="organization-title" /></Field>
        </>)}

        {step === 2 && (<>
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 text-sm">
            {[
              ["الاسم", f.name], ["البريد الإلكتروني", f.email, true], ["رقم الموبايل", fullPhone, true],
              ["الشركة", f.company_name], ["الدولة", `${flag(f.country)} ${countryName(f.country, lang)}`, true],
              ["المجال / النشاط", f.industry || "—"], ["عدد الموظفين", f.company_size || "—", true], ["المسمى الوظيفي", f.job_title || "—"],
            ].map(([k, v, raw]) => (
              <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="text-slate-500">{k}</span>
                <b className="truncate text-navy-900" dir={raw ? "auto" : undefined} data-no-tr={raw || k === "الشركة" || k === "الاسم" ? true : undefined}>{v}</b>
              </div>
            ))}
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl p-2 text-sm text-slate-600 hover:bg-slate-50">
            <input type="checkbox" checked={f.terms} onChange={set("terms")} className="mt-0.5 h-4 w-4 accent-royal-600" />
            <span>أوافق على شروط الاستخدام وسياسة الخصوصية، وأقر إن البيانات اللي كتبتها صحيحة.</span>
          </label>
        </>)}
      </div>

      {err && <p className="mt-4 rounded-xl bg-flag-50 px-4 py-2.5 text-sm font-semibold text-flag">{err}</p>}

      <div className="mt-6 flex gap-2">
        {step > 0 && <Button type="button" variant="outline" onClick={() => { setErr(""); setStep(step - 1); }}><Back size={16} />السابق</Button>}
        <Button type="submit" disabled={isLoading} className="flex-1 shadow-lg shadow-royal-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl"
          style={{ backgroundImage: "linear-gradient(to left,#173fb0,#3b6cf0)" }}>
          {step < 2 ? <>التالي<Next size={16} /></> : isLoading ? "جاري تجهيز شركتك..." : "إنشاء الحساب"}
        </Button>
      </div>
      <p className="mt-5 text-center text-sm text-slate-500">
        لديك حساب بالفعل؟{" "}
        <button type="button" className="font-bold text-royal-600 transition hover:text-flag hover:underline cursor-pointer" onClick={onLogin}>تسجيل الدخول</button>
      </p>
    </form>
  );
}
