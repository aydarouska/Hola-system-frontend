"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";
import { api } from "@/store/store";
import { cls } from "@/lib/format";

const TONE = { bad: "border-s-flag bg-flag-50", warn: "border-s-amber-500 bg-amber-50", info: "border-s-royal-500 bg-royal-50" };

// تنبيهات المالك: بتتحدث كل دقيقة، والعدد الأحمر = التنبيهات المهمة
export function AlertsList({ alerts, onPick }) {
  if (!alerts?.length) return <p className="p-4 text-center text-sm text-slate-500">مفيش تنبيهات. كله تمام ✓</p>;
  return (
    <div className="grid gap-2">
      {alerts.map((a, i) => (
        <Link key={i} href={a.link || "/"} onClick={onPick} className={cls("block rounded-lg border-s-4 p-3 text-sm hover:opacity-80", TONE[a.level])}>
          <p className="font-bold text-navy-900">{a.title}</p>
          {a.detail && <p className="mt-0.5 text-xs text-slate-600">{a.detail}</p>}
        </Link>
      ))}
    </div>
  );
}

export default function AlertsBell() {
  const { data } = api.useGetAlertsQuery(undefined, { pollingInterval: 60000 });
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  const important = data?.filter((a) => a.level !== "info").length || 0;
  return (
    <div ref={box} className="relative">
      <button onClick={() => setOpen(!open)} className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100 cursor-pointer" aria-label="التنبيهات">
        <Bell size={20} />
        {important > 0 && <span className="absolute -top-0.5 -end-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-flag px-1 text-[11px] font-bold text-white">{important}</span>}
      </button>
      {open && (
        <div className="absolute end-0 top-12 z-50 max-h-[70vh] w-[22rem] max-w-[90vw] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
          <p className="mb-2 px-1 font-bold text-navy-900">تنبيهات المالك</p>
          <AlertsList alerts={data} onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
