"use client";
import { useEffect, useState } from "react";
import { LANGS, getLang, setLang } from "@/lib/i18n";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { api, hydrateAuth, signIn } from "@/store/store";
import { Button, Field, Input } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { token, ready } = useSelector((s) => s.auth);
  const [login, { isLoading }] = api.useLoginMutation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");

  useEffect(() => { dispatch(hydrateAuth()); }, [dispatch]);
  useEffect(() => { if (ready && token) router.replace("/"); }, [ready, token, router]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      dispatch(signIn(await login(form).unwrap()));
    } catch (err) {
      setError(err?.data?.error || "السيرفر مش شغال. شغّل الـ Backend الأول");
    }
  };

  const [lang, setL] = useState("ar");
  useEffect(() => { setL(getLang()); }, []);
  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <select data-no-tr value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language"
        className="absolute end-4 top-4 z-10 h-9 rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-600 cursor-pointer">
        {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <div className="relative hidden overflow-hidden bg-navy-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-royal-600/30 blur-3xl" />
        <div className="absolute -bottom-32 -right-16 h-96 w-96 rounded-full bg-flag/20 blur-3xl" />
        <div className="relative flex items-center gap-3 text-2xl font-extrabold">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-royal-500 from-55% to-flag to-55%">H</span>
          Hola System
        </div>
        <div className="relative">
          <h1 className="text-4xl font-extrabold leading-snug">محاسبتك وإدارتك<br />في مكان واحد</h1>
          <p className="mt-4 max-w-md text-royal-100/80">قيود مزدوجة، فواتير، مخزون، وقوائم مالية محسوبة لحظيًا من بياناتك الفعلية.</p>
        </div>
        <p className="relative text-sm text-royal-100/60">Hola System © {new Date().getFullYear()}</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="flex items-center gap-3 text-2xl font-extrabold text-navy-900 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-royal-600 from-55% to-flag to-55% text-white">H</span>
            Hola System
          </div>
          <div>
            <h2 className="text-2xl font-extrabold text-navy-900">تسجيل الدخول</h2>
            <p className="mt-1 text-sm text-slate-500">ادخل بياناتك للوصول إلى لوحة التحكم</p>
          </div>
          <Field label="البريد الإلكتروني">
            <Input type="email" dir="ltr" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <Field label="كلمة المرور">
            <Input type="password" dir="ltr" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </Field>
          {error && <p className="rounded-lg bg-flag-50 px-3 py-2 text-sm font-semibold text-flag">{error}</p>}
          <Button type="submit" disabled={isLoading} className="w-full">{isLoading ? "جاري الدخول..." : "دخول"}</Button>
        </form>
      </div>
    </div>
  );
}
