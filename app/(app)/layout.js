"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import {
  LayoutDashboard, ListTree, NotebookPen, ShoppingCart, ShoppingBag, Wallet, Package, Users, ChartColumn, Settings,
  Menu, LogOut, CircleCheck, TriangleAlert, UserCheck, UserCog, KeyRound, FileUser, ShieldAlert, Landmark, IdCard, FileUp, History, BellRing, ClipboardCheck, FileSignature, Repeat, ClipboardList, Search,
} from "lucide-react";
import { api, hydrateAuth, signOut, toggleSidebar } from "@/store/store";
import { Button, Card, Loading } from "@/components/ui";
import PasswordModal from "@/components/PasswordModal";
import AlertsBell from "@/components/AlertsBell";
import ApprovalPrompt from "@/components/ApprovalPrompt";
import CommandPalette from "@/components/CommandPalette";
import { cls } from "@/lib/format";
import { LANG_KEY, LANGS, getLang, setLang } from "@/lib/i18n";

// كل صفحة ليها صلاحية؛ القائمة بتعرض اللي المستخدم يقدر يفتحه بس
const NAV = [
  ["/my", "تقريري", FileUser, (me) => !!me.repRole],
  ["/", "لوحة التحكم", LayoutDashboard, "dashboard"],
  ["/accounts", "شجرة الحسابات", ListTree, "accounts.view"],
  ["/entries", "القيود اليومية", NotebookPen, "entries.view"],
  ["/recurring", "القيود المتكررة", Repeat, "entries.view"],
  ["/quotes", "عروض الأسعار", FileSignature, "sales.view"],
  ["/sales", "المبيعات", ShoppingCart, "sales.view"],
  ["/purchases", "المشتريات", ShoppingBag, "purchases.view"],
  ["/collections", "متابعة التحصيل", BellRing, (me) => me.permissions.includes("sales.view") || me.permissions.includes("purchases.view")],
  ["/treasury", "الخزينة والبنوك", Landmark, "treasury.view"],
  ["/expenses", "المصروفات", Wallet, "expenses.view"],
  ["/inventory", "المخزون", Package, "inventory.view"],
  ["/stock-counts", "جرد المخزون", ClipboardList, "inventory.view"],
  ["/contacts", "العملاء والموردون", Users, "contacts.view"],
  ["/reps", "المندوبون", UserCheck, "reps.view"],
  ["/payroll", "المرتبات", IdCard, "payroll.view"],
  ["/reports", "التقارير", ChartColumn, "reports"],
  ["/import", "النقل من برنامج قديم", FileUp, "import"],
  ["/users", "المستخدمون والصلاحيات", UserCog, "users"],
  ["/approvals", "طلبات الاعتماد", ClipboardCheck, (me) => ["approve", "sales.create", "purchases.create", "treasury.manage", "expenses.manage"].some((p) => me.permissions.includes(p))],
  ["/audit", "سجل المراقبة", History, "audit"],
  ["/settings", "الإعدادات", Settings, "settings"],
];
// المندوب بيتعامل مع نوع واحد بس
const labelFor = (me, href, label) => (href === "/contacts" && me.repRole ? (me.repRole === "sales" ? "العملاء" : "الموردون") : label);
const allowed = (me, rule) => (typeof rule === "function" ? rule(me) : me.permissions.includes(rule));

export default function AppLayout({ children }) {
  const router = useRouter();
  const path = usePathname();
  const dispatch = useDispatch();
  const { token, ready } = useSelector((s) => s.auth);
  const { collapsed, toasts } = useSelector((s) => s.ui);
  const { data: me, isError } = api.useGetMeQuery(undefined, { skip: !token });
  const { data: settings } = api.useGetSettingsQuery(undefined, { skip: !token });
  const [pwOpen, setPwOpen] = useState(false);

  useEffect(() => { dispatch(hydrateAuth()); }, [dispatch]);
  // لو المستخدم ما اختارش لغة على الجهاز ده، بنطبق اللغة الافتراضية للشركة من الإعدادات
  useEffect(() => {
    const def = settings?.language;
    if (def && LANGS[def] && !localStorage.getItem(LANG_KEY) && def !== "ar") setLang(def);
  }, [settings?.language]);
  useEffect(() => { if (ready && !token) router.replace("/login"); }, [ready, token, router]);
  const nav = me ? NAV.filter(([, , , rule]) => allowed(me, rule)) : [];
  // المندوب مالوش لوحة تحكم الشركة؛ صفحته الرئيسية تقريره
  const home = nav[0]?.[0];
  useEffect(() => { if (me && path === "/" && !me.permissions.includes("dashboard") && home) router.replace(home); }, [me, path, home, router]);

  if (!ready || !token || (!me && !isError)) return <div className="grid min-h-screen place-items-center"><Loading /></div>;
  if (!me) return (
    <div className="grid min-h-screen place-items-center p-6">
      <Card className="max-w-md text-center">
        <p className="text-slate-600">تعذّر تحميل بيانات حسابك. اتأكد إن السيرفر شغال وإن فيه إنترنت.</p>
        <Button className="mt-4" onClick={() => dispatch(signOut())}>تسجيل الدخول من جديد</Button>
      </Card>
    </div>
  );

  const page = NAV.find(([href]) => href === path);
  const permitted = !page || allowed(me, page[3]);
  const title = page ? labelFor(me, page[0], page[1]) : "Hola System";

  return (
    <div className="flex min-h-screen">
      <aside className={cls("no-print sticky top-0 flex h-screen shrink-0 flex-col bg-navy-900 text-white transition-[width] duration-200 max-md:w-[68px]",
        collapsed ? "w-[68px]" : "w-60")}>
        <div className="flex h-16 items-center gap-3 px-4 text-lg font-extrabold">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-royal-500 from-55% to-flag to-55%">H</span>
          <span className={cls("whitespace-nowrap max-md:hidden", collapsed && "hidden")}>Hola System</span>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {nav.map(([href, rawLabel, Icon]) => { const label = labelFor(me, href, rawLabel); return (
            <Link key={href} href={href} title={label}
              className={cls("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition",
                path === href ? "bg-royal-600 font-bold text-white shadow" : "text-royal-100/75 hover:bg-white/10 hover:text-white")}>
              <Icon size={19} className="shrink-0" />
              <span className={cls("whitespace-nowrap max-md:hidden", collapsed && "hidden")}>{label}</span>
            </Link>
          ); })}
        </nav>
        <button onClick={() => dispatch(signOut())} title="تسجيل الخروج"
          className="m-3 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-royal-100/75 hover:bg-flag hover:text-white cursor-pointer">
          <LogOut size={19} className="shrink-0" />
          <span className={cls("whitespace-nowrap max-md:hidden", collapsed && "hidden")}>تسجيل الخروج</span>
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-5 backdrop-blur">
          <div className="flex items-center gap-3">
            <button onClick={() => dispatch(toggleSidebar())} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 max-md:hidden cursor-pointer" aria-label="طي القائمة">
              <Menu size={20} />
            </button>
            <div>
              <p className="text-xs text-slate-400">Hola System / {title}</p>
              <h1 className="text-lg font-extrabold leading-tight text-navy-900">{title}</h1>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <select data-no-tr value={getLang()} onChange={(e) => setLang(e.target.value)} title="Language"
              className="h-9 rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-600 hover:border-royal-500 cursor-pointer">
              {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button onClick={() => window.dispatchEvent(new Event("hola:search"))} title="بحث سريع (Ctrl + K)"
              className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-1.5 text-slate-400 hover:border-royal-500 hover:text-royal-600 cursor-pointer">
              <Search size={16} /><span className="max-md:hidden">بحث</span><kbd className="rounded bg-slate-100 px-1 text-[10px] max-md:hidden">Ctrl K</kbd>
            </button>
            {me.permissions.includes("audit") && <AlertsBell />}
            <span className="rounded-full bg-royal-50 px-3 py-1 font-semibold text-royal-700 max-lg:hidden">
              {settings?.company} · {settings?.currency}
            </span>
            <button onClick={() => setPwOpen(true)} title="تغيير كلمة المرور"
              className="flex items-center gap-2 rounded-xl px-2 py-1 text-start hover:bg-slate-100 cursor-pointer">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-navy-900 font-bold text-white">{(me.name || "م")[0]}</span>
              <span className="leading-tight max-sm:hidden">
                <span className="block font-semibold text-slate-700">{me.name}</span>
                <span className="block text-xs text-slate-400">{me.roleLabel}{me.rep ? ` · ${me.rep.name}` : ""}</span>
              </span>
              <KeyRound size={15} className="text-slate-400 max-sm:hidden" />
            </button>
          </div>
        </header>
        {me.must_change && (
          <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-amber-50 px-5 py-2.5 text-sm font-semibold text-amber-800">
            <span className="flex items-center gap-2"><ShieldAlert size={17} /> إنت داخل بكلمة مرور مؤقتة أو افتراضية. غيّرها عشان تحمي بيانات الشركة.</span>
            <Button size="sm" onClick={() => setPwOpen(true)}>غيّر كلمة المرور</Button>
          </div>
        )}
        <main className="flex-1 space-y-5 p-5">
          {permitted ? children : (
            <Card className="mx-auto max-w-md text-center">
              <ShieldAlert size={36} className="mx-auto text-flag" />
              <p className="mt-3 font-bold text-navy-900">مش مسموح لك تفتح الصفحة دي</p>
              <p className="mt-1 text-sm text-slate-500">لو محتاجها، اطلب من مدير النظام يغيّر صلاحياتك.</p>
            </Card>
          )}
        </main>
      </div>

      <ApprovalPrompt />
      <CommandPalette pages={NAV.filter(([, , , rule]) => allowed(me, rule)).map(([href, label]) => ({ href, label: labelFor(me, href, label) }))} />
      <PasswordModal open={pwOpen} onClose={() => setPwOpen(false)} forced={me.must_change} />

      <div className="no-print fixed bottom-5 left-5 z-50 space-y-2">
        {toasts.map((t) => (
          <div key={t.id} className={cls("animate-pop flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg",
            t.type === "error" ? "bg-flag" : "bg-navy-900")}>
            {t.type === "error" ? <TriangleAlert size={17} /> : <CircleCheck size={17} />}
            {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
