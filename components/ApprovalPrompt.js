"use client";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ShieldQuestion } from "lucide-react";
import { api, setApproval, toast } from "@/store/store";
import { Button, Modal } from "@/components/ui";

// لما عملية تتخطى قواعد الاعتماد: المستخدم يقدر يبعتها للمدير بنفس البيانات بدل ما يعيد كتابتها
export default function ApprovalPrompt() {
  const req = useSelector((s) => s.ui.approval);
  const dispatch = useDispatch();
  const [send, { isLoading }] = api.useRequestApprovalMutation();
  const [done, setDone] = useState(false);
  const close = () => { dispatch(setApproval(null)); setDone(false); };
  const submit = async () => {
    try {
      await send({ kind: req.kind, payload: req.payload, reasons: req.reasons }).unwrap();
      setDone(true);
    } catch (e) { dispatch(toast(e?.data?.error || "تعذّر إرسال الطلب", "error")); }
  };
  return (
    <Modal open={!!req} onClose={close} title="العملية محتاجة موافقة المدير">
      {req && (done ? (
        <div className="grid gap-4 text-center">
          <p className="font-bold text-emerald-700">اتبعت الطلب للمدير ✓</p>
          <p className="text-sm text-slate-600">أول ما يوافق، العملية هتتسجل تلقائيًا باسمك. تقدر تتابع حالة الطلب من صفحة "طلبات الاعتماد".</p>
          <Button onClick={close}>تمام</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <ShieldQuestion size={22} className="shrink-0" />
            <ul className="list-disc ps-4">{req.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          </div>
          <p className="text-sm text-slate-600">تحب تبعتها للمدير يوافق عليها؟</p>
          <div className="flex gap-2">
            <Button onClick={submit} disabled={isLoading}>إرسال طلب اعتماد</Button>
            <Button variant="ghost" onClick={close}>لأ، هعدّلها</Button>
          </div>
        </div>
      ))}
    </Modal>
  );
}
