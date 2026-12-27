"use client";
import { useEffect, useState } from "react";
import LangPicker from "@/components/LangPicker";
import { DEFAULT_LANG, LANGS, getLang, setLang } from "@/lib/i18n";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { api, hydrateAuth, signIn } from "@/store/store";
import { Button, Field, Input } from "@/components/ui";
import RegisterWizard from "@/components/RegisterWizard";

const I = {
  book: <><rect x="5" y="4" width="14" height="16" rx="2" /><path d="M9 9h6M9 13h6M9 17h3" /></>,
  box: <><path d="M3 8l9-5 9 5v8l-9 5-9-5z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
  wallet: <><rect x="3" y="6" width="18" height="13" rx="2.5" /><path d="M3 10h18M16 14.5h2" /></>,
  tax: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8l6 6M9.5 13.5h.01M14.5 8.5h.01" /></>,
  invoice: <><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4M9 12h6M9 16h3" /></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 8h.01M15 8h.01M9 12h.01M15 12h.01M10 21v-4h4v4" /></>,
  repeat: <><path d="M17 2l4 4-4 4" /><path d="M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4" /><path d="M21 13v2a3 3 0 01-3 3H3" /></>,
  payroll: <><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.6-3 2.8-4.8 5.5-4.8s4.9 1.8 5.5 4.8" /><path d="M16 7h5M16 11h5M18 15h3" /></>,
  percent: <><path d="M19 5L5 19" /><circle cx="7" cy="7" r="2.3" /><circle cx="17" cy="17" r="2.3" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" /></>,
};
const Icon = ({ k }) => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{I[k]}</svg>
);
const FEATURES = [
  ["book", "قيود مزدوجة وقوائم مالية لحظية", "ميزان مراجعة، وقائمة دخل، وميزانية عمومية، وتدفقات نقدية، وتغير في حقوق الملكية"],
  ["box", "مبيعات ومشتريات ومخزون", "فواتير وعروض أسعار ومرتجعات وجرد وتنبيهات نقص المخزون"],
  ["wallet", "خزينة وبنوك", "سندات قبض وصرف، وتحويل بين الخزن والبنوك، وقفل الخزنة اليومي"],
  ["payroll", "المرتبات", "التأمينات الاجتماعية تتخصم لوحدها، وشيت إكسل جاهز، واستحقاق المرتبات يتسجل تلقائي في اليوم اللي تحدده"],
  ["tax", "ضريبة القيمة المضافة وضريبة الدخل", "إقرار ضريبة القيمة المضافة وحساب ضريبة الدخل والزكاة جاهزين من بياناتك"],
  ["invoice", "الفاتورة الإلكترونية", "فاتورة ضريبية بباركود QR بمواصفات هيئة الزكاة والضريبة والجمارك، تفعّلها أو تقفلها من الإعدادات"],
  ["building", "الأصول الثابتة", "سجل أصول بتاريخ الشراء والعمر الافتراضي ونسبة الإهلاك اللي تحددها، والإهلاك يتسجل تلقائي كل شهر"],
  ["globe", "5 لغات و11 عملة", "العربية والإنجليزية والفرنسية والألمانية والإسبانية"],
];
const AI = [
  "مساعد محاسبي بالذكاء الاصطناعي تسأله بالعربي",
  "قراءة الفواتير الورقية والصور تلقائيًا",
  "اكتشاف القيود الشاذة والأخطاء قبل ما تتسجل",
  "توقع التدفق النقدي والمبيعات القادمة",
];

// حسابات التجربة: عامة ومكتوبة في README، وبياناتها كلها وهمية
const DEMOS = [
  ["شركة مصرية", "egypt@holasystem.example", "StarEgypt2026"],
  ["شركة إسبانية", "spain@holasystem.example", "MaxSpain2026"],
];

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { token, ready } = useSelector((s) => s.auth);
  const [login, { isLoading }] = api.useLoginMutation();
  const [register, { isLoading: regLoading }] = api.useRegisterMutation();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [lang, setL] = useState(DEFAULT_LANG);

  useEffect(() => { dispatch(hydrateAuth()); setL(getLang()); }, [dispatch]);
  useEffect(() => { if (ready && token) router.replace("/"); }, [ready, token, router]);

  const fail = (err) => setError(
    err?.data?.error ||
    (err?.status === "FETCH_ERROR" || err?.status === 404 || err?.status >= 500 || err?.status === "PARSING_ERROR"
      ? "مش قادر أوصل للسيرفر. اتأكد إن الـ Backend شغال ومربوط بالفرونت"
      : "حصل خطأ. جرّب تاني"));

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "login") dispatch(signIn(await login({ email: form.email, password: form.password }).unwrap()));
      else { await register(form).unwrap(); setDone(true); setForm({ name: "", email: "", password: "" }); }
    } catch (err) { fail(err); }
  };
  const enterDemo = async (email, password) => {
    setError("");
    try { dispatch(signIn(await login({ email, password }).unwrap())); } catch (err) { fail(err); }
  };
  const switchMode = (m) => { setMode(m); setError(""); setDone(false); };

  const tab = (m) => `h-10 rounded-xl px-5 text-sm font-bold transition duration-200 ${mode === m ? "bg-white text-navy-900 shadow-lg shadow-black/25" : "text-white/85 hover:bg-white/15 hover:text-white"}`;

  const Wave = ({ cls, h, d, fill, op, style }) => (
    <svg className={`wv ${cls}`} style={{ height: h, opacity: op, ...style }} viewBox="0 0 2880 320" preserveAspectRatio="none" aria-hidden="true">
      <path fill={fill} d={d} />
    </svg>
  );
  const P1 = "M0,160 C240,60 480,260 720,160 C960,60 1200,260 1440,160 C1680,60 1920,260 2160,160 C2400,60 2640,260 2880,160 V320 H0Z";
  const P2 = "M0,200 C300,110 540,290 720,200 C900,110 1140,290 1440,200 C1740,110 1980,290 2160,200 C2340,110 2580,290 2880,200 V320 H0Z";
  const P3 = "M0,120 C180,200 540,40 720,120 C900,200 1260,40 1440,120 C1620,200 1980,40 2160,120 C2340,200 2700,40 2880,120 V320 H0Z";

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-gradient-to-br from-navy-950 via-navy-900 to-royal-700 text-white">
      {/* خلفية: توهّج وتموّج أحمر ممزوج بالأزرق */}
      <div className="orb pointer-events-none absolute -top-32 -start-24 h-[28rem] w-[28rem] rounded-full bg-royal-500/30 blur-3xl" />
      <div className="orb pointer-events-none absolute top-1/3 -end-32 h-[26rem] w-[26rem] rounded-full bg-flag/25 blur-3xl" style={{ animationDelay: "-4s" }} />
      <div className="wv-wrap h-[56vh]">
        <Wave cls="wv-4" h="100%" d={P3} fill="#3b6cf0" op={0.22} />
        <Wave cls="wv-1" h="82%" d={P1} fill="#d92d3a" op={0.55} />
        <Wave cls="wv-2" h="68%" d={P2} fill="#1d4ed8" op={0.7} />
        <Wave cls="wv-3" h="52%" d={P1} fill="#d92d3a" op={0.4} style={{ mixBlendMode: "screen" }} />
        <Wave cls="wv-1" h="38%" d={P2} fill="#0b1f3f" op={0.85} />
      </div>

      {/* الشريط العلوي */}
      <header className="relative z-40 mx-auto mt-3 flex w-[calc(100%-2rem)] max-w-7xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-white/10 px-5 py-2 shadow-xl shadow-black/20 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-royal-500 from-55% to-flag to-55% text-lg font-extrabold shadow-lg shadow-black/30">H</span>
          <div className="leading-tight">
            <div className="text-lg font-extrabold tracking-wide" data-no-tr>Hola System</div>
            <div className="text-xs text-white/70">برنامج محاسبي متكامل</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-2xl bg-black/15 p-1">
          <button type="button" className={tab("login")} onClick={() => switchMode("login")}>تسجيل الدخول</button>
          <button type="button" className={tab("register")} onClick={() => switchMode("register")}>مستخدم جديد</button>
        </div>
        <LangPicker variant="dark" />
      </header>

      <main style={{ direction: "rtl" }} className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 items-stretch gap-8 px-4 py-4 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-10 lg:px-8">
        {/* نصف النموذج */}
        <div className="rise flex items-center justify-center lg:rounded-[2rem] lg:border lg:border-white/10 lg:bg-white/[0.05] lg:p-6 lg:shadow-2xl lg:shadow-black/20 lg:backdrop-blur-sm" style={{ animationDelay: ".05s", direction: lang === "ar" ? "rtl" : "ltr" }}>
          {mode === "register" ? <RegisterWizard onLogin={() => switchMode("login")} /> : (
          <form onSubmit={submit} className="w-full max-w-[400px] space-y-5 rounded-3xl bg-white p-7 text-slate-800 shadow-2xl shadow-black/40 ring-1 ring-white/40 transition duration-300 hover:shadow-[0_30px_80px_-15px_rgba(0,0,0,.55)]">
            <div className="h-1.5 w-20 rounded-full bg-gradient-to-l from-flag to-royal-600" />
            <div>
              <h1 className="text-2xl font-extrabold text-navy-900">{mode === "login" ? "تسجيل الدخول" : "طلب حساب جديد"}</h1>
              <p className="mt-1 text-sm text-slate-500">
                {mode === "login" ? "ادخل بياناتك للوصول إلى لوحة التحكم" : "سجّل بياناتك وهيفعّل مدير النظام حسابك"}
              </p>
            </div>
            {done ? (
              <div className="space-y-4">
                <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">تم استلام طلبك. هتقدر تدخل بعد ما مدير النظام يوافق على حسابك</p>
                <Button type="button" onClick={() => switchMode("login")} className="w-full">رجوع لتسجيل الدخول</Button>
              </div>
            ) : (<>
              {mode === "register" && (
                <Field label="الاسم">
                  <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Field>
              )}
              <Field label="البريد الإلكتروني">
                <Input type="email" dir="ltr" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </Field>
              <Field label="كلمة المرور">
                <Input type="password" dir="ltr" required minLength={mode === "register" ? 8 : undefined} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </Field>
              {error && <p className="rounded-xl bg-flag-50 px-4 py-2.5 text-sm font-semibold text-flag">{error}</p>}
              <Button type="submit" disabled={isLoading || regLoading}
                style={{ backgroundImage: "linear-gradient(to left,#173fb0,#3b6cf0)" }}
                className="w-full shadow-lg shadow-royal-600/30 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-royal-600/40 active:translate-y-0">
                {mode === "login" ? (isLoading ? "جاري الدخول..." : "دخول") : (regLoading ? "جاري الإرسال..." : "إرسال الطلب")}
              </Button>
              {mode === "login" && (
                <div className="space-y-2.5 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200">
                  <p className="text-center text-sm text-slate-600">جرّب البرنامج من غير تسجيل، ببيانات وهمية</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {DEMOS.map(([name, email, password]) => (
                      <button key={email} type="button" disabled={isLoading} onClick={() => enterDemo(email, password)}
                        className="min-h-11 rounded-xl border border-royal-600/30 bg-white px-2 py-2 text-sm font-bold text-royal-600 transition duration-200 hover:border-royal-600 hover:bg-royal-600 hover:text-white disabled:opacity-60">
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-center text-sm text-slate-500">
                {mode === "login" ? "ليس لديك حساب؟" : "لديك حساب بالفعل؟"}{" "}
                <button type="button" className="font-bold text-royal-600 transition hover:text-flag hover:underline" onClick={() => switchMode(mode === "login" ? "register" : "login")}>
                  {mode === "login" ? "مستخدم جديد" : "تسجيل الدخول"}
                </button>
              </p>
            </>)}
          </form>
          )}
        </div>

        {/* نصف التعريف بالبرنامج */}
        <aside className="rise flex flex-col justify-center" style={{ animationDelay: ".18s", direction: lang === "ar" ? "rtl" : "ltr" }}>
          <h2 className="text-2xl font-extrabold leading-tight drop-shadow-lg xl:text-3xl">
            <span data-no-tr className="bg-gradient-to-l from-white to-royal-100 bg-clip-text text-transparent">Hola System</span> <span className="text-white/40">·</span> <span>برنامج محاسبي متكامل</span>
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-white/75 [@media(max-height:800px)]:hidden">كل حسابات شركتك وإدارتها في مكان واحد، بلغتك وبعملتك، ومن أي جهاز.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {FEATURES.map(([ic, t, d], i) => (
              <li key={t} className={`group rise rounded-xl border border-white/15 bg-white/10 px-4 py-3.5 shadow-lg shadow-black/10 backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-white/35 hover:bg-white/20 hover:shadow-2xl hover:shadow-black/30 `} style={{ animationDelay: `${0.3 + i * 0.05}s` }} title={d}>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-royal-500 to-flag shadow-md shadow-black/30 transition duration-300 group-hover:scale-110 group-hover:rotate-6"><Icon k={ic} /></span>
                  <div className="min-w-0"><div className="text-[15px] font-bold leading-snug">{t}</div><div className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/75 [@media(max-height:800px)]:line-clamp-1">{d}</div></div>
                </div>
              </li>
            ))}
          </ul>
          <div className="rise mt-3 rounded-2xl border border-white/20 bg-gradient-to-br from-white/20 to-white/5 px-5 py-4 shadow-xl shadow-black/20 backdrop-blur-md transition duration-300 hover:border-white/35 hover:shadow-2xl" style={{ animationDelay: ".75s" }}>
            <div className="flex items-center gap-2.5 text-lg font-extrabold">
              <span className="rounded-lg bg-flag px-2.5 py-0.5 text-sm shadow-md shadow-flag/40">AI</span>
              الذكاء الاصطناعي داخل البرنامج
            </div>
            <ul className="mt-3 grid gap-x-4 gap-y-1.5 text-[15px] text-white/90 sm:grid-cols-2">
              {AI.map((a) => (
                <li key={a} className="flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 transition hover:bg-white/10">
                  <span>{a}</span>
                  <span className="shrink-0 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">قريبًا</span>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </main>
      <p className="pointer-events-none absolute inset-x-0 bottom-1 z-10 text-center text-[11px] text-white/50" data-no-tr>Hola System © {new Date().getFullYear()}</p>
    </div>
  );
}
