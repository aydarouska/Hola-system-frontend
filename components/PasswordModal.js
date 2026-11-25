"use client";
import { useState } from "react";
import { api } from "@/store/store";
import { Button, Field, Input, Modal, useRun } from "@/components/ui";

export default function PasswordModal({ open, onClose, forced }) {
  const [changePassword, { isLoading }] = api.useChangePasswordMutation();
  const run = useRun();
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (f.next.length < 8) return setErr("كلمة المرور الجديدة لازم تكون 8 حروف على الأقل");
    if (f.next !== f.confirm) return setErr("تأكيد كلمة المرور مش مطابق");
    if (await run(changePassword({ current: f.current, next: f.next }), "اتغيّرت كلمة المرور")) { setF({ current: "", next: "", confirm: "" }); onClose(); }
  };
  return (
    <Modal open={open} onClose={onClose} title="تغيير كلمة المرور">
      <form onSubmit={submit} className="grid gap-4">
        {forced && <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-700">إنت داخل بكلمة مرور مؤقتة أو افتراضية. غيّرها دلوقتي عشان تحمي بيانات الشركة.</p>}
        <Field label="كلمة المرور الحالية"><Input dir="ltr" type="password" autoComplete="current-password" required value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></Field>
        <Field label="كلمة المرور الجديدة (8 حروف على الأقل)"><Input dir="ltr" type="password" autoComplete="new-password" required value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} /></Field>
        <Field label="تأكيد كلمة المرور الجديدة"><Input dir="ltr" type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        {err && <p className="rounded-lg bg-flag-50 px-3 py-2 text-sm font-semibold text-flag">{err}</p>}
        <p className="text-xs text-slate-400">بعد التغيير، أي جهاز تاني داخل بحسابك هيتطلب منه يسجّل دخول من جديد.</p>
        <Button type="submit" disabled={isLoading}>حفظ كلمة المرور</Button>
      </form>
    </Modal>
  );
}
