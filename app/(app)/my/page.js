"use client";
import RepReport from "@/components/RepReport";
import { Empty, Loading, useMe } from "@/components/ui";

// صفحة المندوب الرئيسية: تقرير مديونيته هو
export default function MyReportPage() {
  const me = useMe();
  if (!me) return <Loading />;
  if (!me.rep) return <Empty text="حسابك مش مربوط بمندوب لسه. كلّم مدير النظام يربطه من شاشة المستخدمين." />;
  return <RepReport id={me.rep.id} />;
}
