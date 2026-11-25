"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { api } from "@/store/store";
import { InvoiceDetail } from "@/components/InvoicesPage";
import Statement from "@/components/Statement";
import { cls } from "@/lib/format";

const ICON = { contact: "👤", invoice: "🧾", product: "📦", account: "📒", entry: "📝", quote: "📄", employee: "🪪", page: "↩" };

// البحث السريع: Ctrl + K من أي مكان. بيدور في العملاء والفواتير والأصناف والحسابات والقيود وصفحات البرنامج
export default function CommandPalette({ pages }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [deb, setDeb] = useState("");
  const [sel, setSel] = useState(0);
  const [invoice, setInvoice] = useState(null);
  const [contact, setContact] = useState(null);
  const input = useRef(null);
  const router = useRouter();
  const { data, isFetching } = api.useSearchQuery(deb, { skip: deb.length < 1 });
  useEffect(() => {
    const key = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); }
      if (e.key === "Escape") setOpen(false);
    };
    const show = () => setOpen(true);
    window.addEventListener("keydown", key);
    window.addEventListener("hola:search", show);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("hola:search", show); };
  }, []);
  useEffect(() => { const t = setTimeout(() => setDeb(q.trim()), 250); return () => clearTimeout(t); }, [q]);
  useEffect(() => { if (open) { setQ(""); setSel(0); setTimeout(() => input.current?.focus(), 30); } }, [open]);
  const pageHits = q.trim() ? pages.filter((p) => p.label.includes(q.trim())).map((p) => ({ type: "page", title: p.label, sub: "صفحة", link: p.href })) : [];
  const results = [...pageHits, ...(deb === q.trim() && data ? data : [])];
  const pick = (r) => {
    setOpen(false);
    if (r.type === "invoice") setInvoice(r.id);
    else if (r.type === "contact") setContact(r.data);
    else if (r.link) router.push(r.link);
  };
  const onKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    if (e.key === "Enter" && results[sel]) pick(results[sel]);
  };
  return (
    <>
      {open && (
        <div className="no-print fixed inset-0 z-[60] flex items-start justify-center bg-black/40 p-4 pt-[12vh]" onMouseDown={() => setOpen(false)}>
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-slate-100 px-4">
              <Search size={18} className="text-slate-400" />
              <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(0); }} onKeyDown={onKey}
                placeholder="دوّر على عميل، رقم فاتورة، صنف، حساب، صفحة..." className="h-14 flex-1 bg-transparent text-base outline-none" />
              <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-500">Esc</kbd>
            </div>
            <div className="max-h-[55vh] overflow-y-auto p-2">
              {!q.trim() && <p className="p-4 text-center text-sm text-slate-400">اكتب أي حاجة... (اسم، رقم فاتورة، كود صنف، رقم قيد)</p>}
              {q.trim() && !results.length && <p className="p-4 text-center text-sm text-slate-400">{isFetching ? "بدوّر..." : "مفيش نتايج"}</p>}
              {results.map((r, i) => (
                <button key={`${r.type}${r.id}${i}`} onMouseEnter={() => setSel(i)} onClick={() => pick(r)}
                  className={cls("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start cursor-pointer", i === sel && "bg-royal-50")}>
                  <span className="text-lg">{ICON[r.type]}</span>
                  <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy-900">{r.title}</span>
                    <span className="block truncate text-xs text-slate-500">{r.sub}</span></span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      <InvoiceDetail id={invoice} onClose={() => setInvoice(null)} />
      <Statement contact={contact} onClose={() => setContact(null)} />
    </>
  );
}
