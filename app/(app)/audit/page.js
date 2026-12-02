"use client";
import { useState } from "react";
import { api } from "@/store/store";
import { Badge, Card, DataTable, SearchInput } from "@/components/ui";

// ترجمة المسارات لكلام مفهوم
const ACTIONS = [
  [/^\/api\/login/, "تسجيل دخول"], [/^\/api\/logout/, "تسجيل خروج"], [/^\/api\/me\/password/, "تغيير كلمة المرور"],
  [/^\/api\/invoices\/\d+\/pay/, "تحصيل / سداد فاتورة"], [/^\/api\/invoices/, "فاتورة جديدة"], [/^\/api\/entries\/\d+\/post/, "ترحيل قيد"],
  [/^\/api\/entries\/\d+\/reverse/, "عكس قيد"], [/^\/api\/entries\/\d+/, "حذف قيد مسودة"], [/^\/api\/entries/, "قيد جديد"],
  [/^\/api\/vouchers/, "سند خزينة"], [/^\/api\/treasury/, "خزنة / بنك جديد"], [/^\/api\/expenses/, "مصروف"],
  [/^\/api\/import\/accounts/, "استيراد شجرة حسابات"], [/^\/api\/import\/entries/, "استيراد قيود"], [/^\/api\/import\/opening/, "أرصدة افتتاحية"],
  [/^\/api\/payroll\/\d+\/post/, "ترحيل مسير رواتب"], [/^\/api\/payroll\/\d+\/pay/, "صرف رواتب"], [/^\/api\/payroll\/\d+\/lines/, "تعديل مسير رواتب"],
  [/^\/api\/payroll/, "مسير رواتب"], [/^\/api\/employees/, "بيانات موظف"], [/^\/api\/advances/, "سلفة موظف"],
  [/^\/api\/users/, "المستخدمين"], [/^\/api\/settings/, "الإعدادات"], [/^\/api\/accounts/, "شجرة الحسابات"], [/^\/api\/products/, "صنف"],
  [/^\/api\/contacts/, "عميل / مورد"], [/^\/api\/reps/, "مندوب"],
  [/^\/api\/assets\/\d+\/dispose/, "بيع / استبعاد أصل"], [/^\/api\/assets-depreciate/, "تسجيل الإهلاك المستحق"], [/^\/api\/assets/, "أصل ثابت"],
  [/^\/api\/commissions\/rates/, "نسب العمولات"], [/^\/api\/commissions\/calc/, "تسجيل عمولات المناديب"], [/^\/api\/commissions\/\d+\/pay/, "صرف عمولة"],
  [/^\/api\/commissions/, "عمولة"], [/^\/api\/payroll-settings/, "إعدادات المرتبات"],
  [/^\/api\/platform\/tenants\/\d+\/enter/, "دخول لشركة"], [/^\/api\/platform\/tenants\/\d+\/access/, "بيانات دخول شركة"], [/^\/api\/platform/, "إدارة المنصة"],
  [/^\/api\/me\/profile/, "الملف الشخصي"], [/^\/api\/me\/avatar/, "الصورة الشخصية"], [/^\/api\/me\/sessions/, "جلسات الدخول"], [/^\/api\/register/, "تسجيل شركة جديدة"],
];
const action = (l) => (ACTIONS.find(([re]) => re.test(l.path))?.[1] || l.path) + (l.method === "DELETE" ? " (حذف)" : l.method === "PUT" ? " (تعديل)" : "");
// تفاصيل الاستيراد بتبقى طويلة، فبنعرض أول جزء والباقي عند الوقوف بالماوس
const isDry = (l) => /"dryRun":true/.test(l.detail || "");

export default function AuditPage() {
  const [q, setQ] = useState("");
  const { data } = api.useGetAuditQuery(q);
  const rows = data?.filter((l) => !isDry(l)); // الفحص قبل الاستيراد مش عملية حقيقية
  return (
    <Card title="سجل المراقبة" exportTitle="سجل المراقبة">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="بحث باسم المستخدم أو العملية..." />
        <p className="text-xs text-slate-500">كل عملية تعديل في البرنامج بتتسجل هنا: مين عملها، وإمتى، ونجحت ولا اترفضت. السجل ده ميتعدلش ولا يتمسح من البرنامج.</p>
      </div>
      <DataTable rows={rows} empty="لا توجد عمليات" columns={[
        { key: "at", label: "الوقت", render: (l) => <span dir="ltr" className="whitespace-nowrap">{new Date(l.at).toLocaleString("en-GB")}</span> },
        { key: "user_name", label: "المستخدم", render: (l) => <b>{l.user_name || "-"}</b> },
        { key: "action", label: "العملية", render: action },
        { key: "status", label: "النتيجة", render: (l) => (l.status < 400 ? <Badge tone="green">تمت</Badge> : <Badge tone="red">مرفوضة ({l.status})</Badge>) },
        { key: "detail", label: "التفاصيل", render: (l) => <span className="block max-w-md truncate text-xs text-slate-500" title={l.detail}>{l.detail}</span> },
        { key: "ip", label: "الجهاز", render: (l) => <span dir="ltr" className="text-xs text-slate-400">{l.ip}</span> },
      ]} />
    </Card>
  );
}
