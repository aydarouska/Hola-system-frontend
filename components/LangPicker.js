"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { DEFAULT_LANG, LANGS, getLang, setLang } from "@/lib/i18n";
import { cls } from "@/lib/format";

// أعلام مرسومة SVG (أعلام الإيموجي مبتظهرش على ويندوز)
function UK() {
  const id = useId().replace(/:/g, "");
  return (
    <>
      <clipPath id={`t${id}`}><path d="M30,15h30v15zv15h-30zh-30v-15zv-15h30z" /></clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0L60,30M60,0L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0L60,30M60,0L0,30" clipPath={`url(#t${id})`} stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0v30M0,15h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0v30M0,15h60" stroke="#C8102E" strokeWidth="6" />
    </>
  );
}
const FLAGS = {
  ar: () => (
    <>
      <rect width="60" height="30" fill="#006C35" />
      <path d="M17 11c2-2 4 1 6-1s3 1 5-1 4 1 6-1 3 1 5-1 3 1 4 0" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M19 15c3-1.5 5 1 8-.5s5 1 8-.5 4 1 6 0" stroke="#fff" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M18 21h22M40 21l3-1.2v2.4z" stroke="#fff" strokeWidth="1.6" fill="#fff" strokeLinecap="round" />
    </>
  ),
  en: UK,
  fr: () => (<><rect width="20" height="30" fill="#002395" /><rect x="20" width="20" height="30" fill="#fff" /><rect x="40" width="20" height="30" fill="#ED2939" /></>),
  de: () => (<><rect width="60" height="10" fill="#000" /><rect y="10" width="60" height="10" fill="#DD0000" /><rect y="20" width="60" height="10" fill="#FFCE00" /></>),
  es: () => (<><rect width="60" height="30" fill="#AA151B" /><rect y="7.5" width="60" height="15" fill="#F1BF00" /></>),
};
export function Flag({ lang, className }) {
  const F = FLAGS[lang] || FLAGS.ar;
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice" className={cls("h-4 w-6 shrink-0 rounded-[3px] shadow-sm ring-1 ring-black/10", className)} aria-hidden="true">
      <F />
    </svg>
  );
}

// variant: dark (صفحة الدخول) / light (الشريط اللي فوق) / field (خانة في فورم)
// بدون value/onChange بيغيّر لغة الجهاز على طول
export default function LangPicker({ variant = "light", value, onChange, className }) {
  const [open, setOpen] = useState(false);
  const [cur, setCur] = useState(DEFAULT_LANG);
  const ref = useRef(null);
  useEffect(() => { setCur(getLang()); }, []);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", off); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", off); document.removeEventListener("keydown", esc); };
  }, [open]);
  const sel = value ?? cur;
  const pick = (k) => { setOpen(false); if (onChange) onChange(k); else if (k !== cur) setLang(k); };
  const btn = {
    dark: "h-10 rounded-xl border border-white/20 bg-white/10 px-3 font-semibold text-white hover:bg-white/20",
    light: "h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-slate-600 hover:border-royal-500",
    field: "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-slate-800 hover:border-royal-500",
  }[variant];
  return (
    <div ref={ref} className={cls("relative", variant === "field" && "w-full", className)} data-no-tr>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-haspopup="listbox" aria-expanded={open} aria-label="Language"
        className={cls("flex cursor-pointer items-center gap-2 text-sm outline-none transition focus:ring-2 focus:ring-royal-500/40", btn)}>
        <Flag lang={sel} />
        <span className={cls("whitespace-nowrap", variant === "field" && "flex-1 text-start")}>{LANGS[sel]?.label}</span>
        <ChevronDown size={15} className={cls("shrink-0 opacity-60 transition", open && "rotate-180")} />
      </button>
      {open && (
        <ul role="listbox" className="absolute end-0 top-full z-50 mt-1.5 min-w-full overflow-hidden rounded-xl border border-slate-200 bg-white p-1 text-sm text-slate-700 shadow-2xl shadow-slate-900/20" style={{ animation: "pop .15s ease-out" }}>
          {Object.entries(LANGS).map(([k, v]) => (
            <li key={k}>
              <button type="button" role="option" aria-selected={k === sel} onClick={() => pick(k)}
                className={cls("flex w-full cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-start hover:bg-royal-50", k === sel && "bg-royal-50 font-bold text-royal-700")}>
                <Flag lang={k} /><span className="flex-1">{v.label}</span>{k === sel && <Check size={15} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
