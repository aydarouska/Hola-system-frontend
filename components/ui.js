"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useDispatch } from "react-redux";
import { FileSpreadsheet, FileText, Search, X } from "lucide-react";
import { exportElementToExcel, printElement } from "@/lib/excel";
import { api, setApproval, toast } from "@/store/store";
import { cls } from "@/lib/format";

// ---------- hooks ----------
// سجل مفتوح في شباك (فاتورة، قيد...) ليه رابط خاص: ?id=12. كده كليك يمين على الصف بيظهر "فتح في علامة تبويب جديدة"
export function useUrlRecord(key = "id") {
  const path = usePathname();
  const [val, setVal] = useState(null);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get(key);
    setVal(v ? (isNaN(+v) ? v : +v) : null);
  }, [key, path]);
  const sync = (v) => {
    const u = new URL(window.location.href);
    if (v == null) u.searchParams.delete(key); else u.searchParams.set(key, v);
    window.history.replaceState(window.history.state, "", u);
  };
  const open = useCallback((v) => { setVal(v); sync(v); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = useCallback(() => { setVal(null); sync(null); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const href = (v) => `${path}?${key}=${v}`;
  return [val, open, close, href];
}
// بينفّذ mutation ويعرض رسالة نجاح أو خطأ. بيرجع false لو فشل.
export function useRun() {
  const dispatch = useDispatch();
  return async (promise, okMsg) => {
    try {
      const r = await promise.unwrap();
      if (okMsg) dispatch(toast(okMsg));
      return r ?? true;
    } catch (e) {
      // العملية محتاجة موافقة المدير: نعرض على المستخدم إنه يبعت طلب اعتماد بنفس البيانات
      const kind = { addInvoice: "invoice", addVoucher: "voucher", addExpense: "expense" }[promise.arg?.endpointName];
      if (e?.status === 409 && e?.data?.approval && kind) {
        dispatch(setApproval({ kind, payload: promise.arg.originalArgs, reasons: e.data.approval.reasons }));
        return false;
      }
      dispatch(toast(e?.data?.error || "حصل خطأ. اتأكد إن سيرفر الـ Backend شغال", "error"));
      return false;
    }
  };
}
// الصلاحيات: can('sales.create') بترجع true لو المستخدم الحالي عنده الصلاحية
export function useMe() {
  return api.useGetMeQuery().data;
}
export function useCan() {
  const me = useMe();
  return (p) => !!me?.permissions?.includes(p);
}
export function useCurrency() {
  return api.useGetSettingsQuery().data?.currency || "";
}

// ---------- عناصر أساسية ----------
const VARIANTS = {
  primary: "bg-royal-600 text-white hover:bg-royal-700 shadow-sm",
  ghost: "bg-royal-50 text-royal-700 hover:bg-royal-100",
  outline: "border border-slate-300 text-slate-700 hover:bg-slate-50 bg-white",
  danger: "bg-flag-50 text-flag hover:bg-flag hover:text-white",
};
export function Button({ variant = "primary", size = "md", className, children, ...p }) {
  return (
    <button
      {...p}
      className={cls(
        "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition active:scale-[.98] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap",
        size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm",
        VARIANTS[variant], className
      )}
    >
      {children}
    </button>
  );
}

export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-royal-500 focus:ring-2 focus:ring-royal-100";
export function Field({ label, children, className }) {
  return (
    <label className={cls("grid gap-1.5 text-sm font-semibold text-slate-700", className)}>
      {label}
      {children}
    </label>
  );
}
export const Input = (p) => <input {...p} className={cls(inputCls, p.className)} />;
export const Select = ({ children, ...p }) => <select {...p} className={cls(inputCls, p.className)}>{children}</select>;

export function SearchInput({ value, onChange, placeholder = "بحث..." }) {
  return (
    <div className="relative w-full max-w-xs">
      <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cls(inputCls, "ps-9")} />
    </div>
  );
}

// زرارين إكسل و PDF بيصدّروا الجزء اللي الـ ref بيشاور عليه (جداوله وعناوينه)
export function ExportButtons({ target, title, subtitle, extra }) {
  const dispatch = useDispatch();
  const st = api.useGetSettingsQuery().data || {};
  const [busy, setBusy] = useState(false);
  // رأس الورقة: اسم الشركة وعنوانها وتليفونها ورقمها الضريبي من الإعدادات
  const letter = [st.address, st.phone && "ت: " + st.phone, st.tax_no && "الرقم الضريبي: " + st.tax_no].filter(Boolean).join(" · ");
  const opts = () => ({ title: typeof title === "function" ? title() : title, subtitle, extra: extra || letter, company: st.company });
  const excel = async () => {
    if (!target.current) return;
    setBusy(true);
    try { await exportElementToExcel(target.current, opts()); }
    catch (e) { dispatch(toast("تعذّر إنشاء ملف الإكسل: " + e.message, "error")); }
    setBusy(false);
  };
  return (
    <span className="no-print inline-flex gap-1.5">
      <Button type="button" variant="outline" size="sm" onClick={excel} disabled={busy} title="تنزيل ملف إكسل">
        <FileSpreadsheet size={15} className="text-emerald-600" /> إكسل
      </Button>
      <Button type="button" variant="outline" size="sm" onClick={() => target.current && printElement(target.current, opts())} title="طباعة أو حفظ PDF">
        <FileText size={15} className="text-flag" /> PDF
      </Button>
    </span>
  );
}

export function Card({ title, actions, children, className, exportTitle, exportSubtitle }) {
  const body = useRef(null);
  const exp = exportTitle && <ExportButtons target={body} title={exportTitle} subtitle={exportSubtitle} />;
  return (
    <section className={cls("min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm", className)}>
      {(title || actions || exp) && (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <h2 className="font-bold text-navy-900">{title}</h2>
          <div className="flex flex-wrap items-center gap-2 no-print">{actions}{exp}</div>
        </header>
      )}
      <div ref={body} className="p-5">{children}</div>
    </section>
  );
}

const TONES = {
  green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", red: "bg-flag-50 text-flag",
  blue: "bg-royal-50 text-royal-700", gray: "bg-slate-100 text-slate-600",
};
export const Badge = ({ tone = "gray", children }) => (
  <span className={cls("inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONES[tone])}>{children}</span>
);

export const Loading = ({ text = "جاري التحميل..." }) => (
  <div className="flex items-center justify-center gap-3 py-10 text-sm text-slate-500">
    <span className="h-5 w-5 animate-spin rounded-full border-2 border-royal-100 border-t-royal-600" />
    {text}
  </div>
);
export const Empty = ({ text }) => <p className="py-10 text-center text-sm text-slate-500">{text}</p>;

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-slate-100 p-1 no-print">
      {tabs.map(([key, label]) => (
        <button key={key} onClick={() => onChange(key)}
          className={cls("rounded-lg px-3.5 py-1.5 text-sm font-semibold transition cursor-pointer",
            value === key ? "bg-white text-royal-700 shadow-sm" : "text-slate-600 hover:text-navy-900")}>
          {label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide, exportTitle, exportSubtitle, exportExtra }) {
  const body = useRef(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-navy-950/50 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()}
        className={cls("animate-pop my-8 w-full rounded-2xl bg-white shadow-2xl", wide ? "max-w-3xl" : "max-w-lg")}>
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h3 className="text-lg font-bold text-navy-900">{title}</h3>
          <span className="flex-1" />
          {exportTitle && <span className="me-2"><ExportButtons target={body} title={exportTitle || title} subtitle={exportSubtitle} extra={exportExtra} /></span>}
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer" aria-label="إغلاق">
            <X size={18} />
          </button>
        </header>
        <div ref={body} className="p-5">{children}</div>
      </div>
    </div>
  );
}

// columns: [{ key, label, num, render }]
const NOLINK = new Set(["copy", "edit", "wa", "act"]); // خانات فيها أزرار، مينفعش تبقى جوه رابط
export function DataTable({ columns, rows, onRowClick, rowHref, empty = "لا توجد بيانات", footer }) {
  if (!rows) return <Loading />;
  if (!rows.length) return <Empty text={empty} />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} className={cls("border-b border-slate-200 px-3 py-2.5 font-semibold text-slate-500 whitespace-nowrap", c.num ? "text-left" : "text-start")}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const href = rowHref && onRowClick ? rowHref(r) : null;
            // الضغطة العادية بتفتح الشباك هنا، وكليك يمين / الزرار الأوسط / Ctrl بيفتح الرابط في تبويب جديد
            const go = (e) => { if (e.button === 0 && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); onRowClick(r); } };
            return (
              <tr key={r.id ?? i} onClick={onRowClick && !href ? () => onRowClick(r) : undefined}
                className={cls("border-b border-slate-100 last:border-0", onRowClick && "cursor-pointer hover:bg-royal-50/70")}>
                {columns.map((c) => {
                  const content = c.render ? c.render(r) : r[c.key];
                  const link = href && !NOLINK.has(c.key);
                  return (
                    <td key={c.key} dir={c.num ? "ltr" : undefined} className={cls(link ? "p-0" : "px-3 py-2.5", c.num && "text-left tabular-nums")}>
                      {link ? <a href={href} onClick={go} className="block px-3 py-2.5 text-inherit no-underline">{content}</a> : content}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
        {footer}
      </table>
    </div>
  );
}
