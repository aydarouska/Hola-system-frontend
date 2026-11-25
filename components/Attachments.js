"use client";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { ImageIcon, Paperclip, Upload } from "lucide-react";
import { api, toast } from "@/store/store";

const ACCEPT = ".jpg,.jpeg,.png,.webp,.gif,.pdf,.xls,.xlsx,.csv,.doc,.docx";
const MAX_MB = 200;
// رفع الملف خام مع شريط تقدم (XMLHttpRequest عشان نعرف النسبة)
function uploadFile(file, refType, refId, onProgress) {
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open("POST", `/api/attachments?ref_type=${refType}&ref_id=${refId}&name=${encodeURIComponent(file.name)}`);
    x.setRequestHeader("authorization", "Bearer " + localStorage.getItem("hola_token"));
    x.setRequestHeader("content-type", "application/octet-stream");
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    x.onload = () => { let j = {}; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 ? resolve(j) : reject(new Error(j.error || `تعذّر الرفع (${x.status})`)); };
    x.onerror = () => reject(new Error("تعذّر الاتصال بالسيرفر"));
    x.send(file);
  });
}
const ICONS = { pdf: ["PDF", "text-flag"], xls: ["XLS", "text-emerald-600"], xlsx: ["XLS", "text-emerald-600"], csv: ["CSV", "text-emerald-600"], doc: ["DOC", "text-royal-600"], docx: ["DOC", "text-royal-600"] };
const kb = (n) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

// الصور والـ PDF بتتفتح في تاب جديد، والإكسل والوورد بيتنزلوا بنفس اسمهم
export async function openAttachment(a) {
  const r = await fetch(`/api/attachments/${a.id}/file`, { headers: { authorization: "Bearer " + localStorage.getItem("hola_token") } });
  if (!r.ok) return false;
  const url = URL.createObjectURL(await r.blob());
  if (/^image\/|pdf$/.test(a.mime)) window.open(url, "_blank");
  else { const l = document.createElement("a"); l.href = url; l.download = a.name; document.body.appendChild(l); l.click(); l.remove(); }
  return true;
}

// مرفقات أي مستند: refType = invoice | expense | voucher | entry | quote
export default function Attachments({ refType, refId, canAdd = true }) {
  const { data } = api.useGetAttachmentsQuery({ ref_type: refType, ref_id: refId }, { skip: !refId });
  const dispatch = useDispatch();
  const [progress, setProgress] = useState(null);
  const upload = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = "";
    for (const f of files) {
      if (f.size > MAX_MB * 1024 * 1024) { dispatch(toast(`${f.name} أكبر من ${MAX_MB} ميجا`, "error")); continue; }
      try {
        setProgress({ name: f.name, pct: 0 });
        await uploadFile(f, refType, refId, (pct) => setProgress({ name: f.name, pct }));
        dispatch(toast(`اترفع ${f.name}`));
      } catch (err) { dispatch(toast(`${f.name}: ${err.message}`, "error")); }
    }
    setProgress(null);
    dispatch(api.util.invalidateTags(["Data"]));
  };
  return (
    <div className="no-print rounded-xl border border-slate-200 p-3">
      <div className="mb-2 flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-sm font-bold text-navy-900"><Paperclip size={15} /> المرفقات {data?.length ? `(${data.length})` : ""}</p>
        {canAdd && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-royal-700 hover:bg-royal-50">
            <Upload size={14} /> {progress ? `جاري رفع ${progress.name} ${progress.pct}%` : "إرفاق ملف"}
            <input type="file" multiple accept={ACCEPT} className="hidden" onChange={upload} disabled={!!progress} />
          </label>
        )}
      </div>
      {progress && <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-royal-600 transition-all" style={{ width: `${progress.pct}%` }} /></div>}
      {!data?.length ? <p className="text-xs text-slate-400">مفيش مرفقات. تقدر ترفع صور، PDF، إكسل، أو وورد (لحد {MAX_MB} ميجا للملف).</p> : (
        <div className="flex flex-wrap gap-2">
          {data.map((a) => (
            <button key={a.id} onClick={async () => { if (!(await openAttachment(a))) dispatch(toast("تعذّر فتح المرفق", "error")); }} title={`${a.created_by_name || ""} · ${kb(a.size)}`}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-royal-50 cursor-pointer">
              {a.mime.startsWith("image/") ? <ImageIcon size={14} className="text-royal-600" />
                : <span className={`text-[10px] font-extrabold ${(ICONS[a.name.split(".").pop().toLowerCase()] || ["", "text-slate-500"])[1]}`}>{(ICONS[a.name.split(".").pop().toLowerCase()] || ["FILE"])[0]}</span>}
              {a.name} <span className="font-normal text-slate-400">{kb(a.size)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
