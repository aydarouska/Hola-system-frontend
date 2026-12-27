"use client";
import { useEffect, useState } from "react";
import LangPicker from "@/components/LangPicker";
import { api } from "@/store/store";
import { useDispatch } from "react-redux";
import { DatabaseBackup, Download, Trash2 } from "lucide-react";
import { toast } from "@/store/store";
import { Badge, Button, Card, Field, Input, Loading, Modal, Select, useRun } from "@/components/ui";
import { leafAccounts } from "@/lib/format";
import { CURRENCIES, DEFAULT_LANG, LANGS, getLang, setLang } from "@/lib/i18n";

// الحسابات اللي النظام بيستخدمها تلقائيًا (الفواتير والتحصيل والمرتبات والأرصدة الافتتاحية)
const ROLES = [
  ["receivable", "العملاء (المدينون)", "asset", "1100"], ["payable", "الموردون (الدائنون)", "liability", "2010"],
  ["inventory", "المخزون", "asset", "1200"], ["sales", "إيرادات المبيعات", "revenue", "4010"], ["cogs", "تكلفة البضاعة المباعة", "expense", "5000"],
  ["salaries", "مصروف الرواتب", "expense", "5020"], ["salaries_payable", "رواتب مستحقة", "liability", "2100"],
  ["advances", "سلف الموظفين", "asset", "1300"], ["opening", "أرصدة افتتاحية", "equity", "3900"],
  ["vat_output", "ضريبة القيمة المضافة - مخرجات", "liability", "2200"], ["vat_input", "ضريبة القيمة المضافة - مدخلات", "asset", "1400"],
  ["wht_payable", "ضريبة خصم من المنبع مستحقة", "liability", "2210"], ["wht_receivable", "ضريبة خصم من المنبع مدينة", "asset", "1410"],
];

function Backups() {
  const { data } = api.useGetBackupsQuery();
  const [make, m] = api.useMakeBackupMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const token = typeof window !== "undefined" ? localStorage.getItem("hola_token") : "";
  const download = async () => {
    try {
      const r = await fetch("/api/backup/download", { headers: { authorization: "Bearer " + token } });
      if (!r.ok) throw new Error();
      const blob = await r.blob();
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `hola-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    } catch { dispatch(toast("تعذّر تنزيل النسخة", "error")); }
  };
  return (
    <Card title="النسخ الاحتياطي">
      <p className="mb-3 text-sm text-slate-600">البرنامج بيعمل نسخة كاملة من كل البيانات <b>كل يوم تلقائيًا</b> وبيحتفظ بآخر 30 يوم في فولدر:</p>
      <p dir="ltr" className="mb-4 rounded-lg bg-slate-100 px-3 py-2 text-left font-mono text-xs">{data?.dir}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button type="button" onClick={() => run(make(), "اتعملت نسخة احتياطية")} disabled={m.isLoading}><DatabaseBackup size={16} /> نسخة احتياطية دلوقتي</Button>
        <Button type="button" variant="outline" onClick={download}><Download size={16} /> تنزيل نسخة على جهازي</Button>
      </div>
      {data?.list?.length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-lg border border-slate-200 text-sm">
          {data.list.slice(0, 15).map((b) => (
            <div key={b.name} className="flex justify-between border-b border-slate-100 px-3 py-1.5 last:border-0"><span dir="ltr">{b.name}</span><span className="text-slate-400">{Math.ceil(b.size / 1024)} KB</span></div>
          ))}
        </div>
      )}
      <p className="mt-3 text-sm text-slate-600">ملفات المرفقات (الصور والـ PDF والإكسل والوورد) محفوظة في فولدر لوحدها، وخدها في النسخة اليدوية كمان:</p>
      <p dir="ltr" className="mt-1 rounded-lg bg-slate-100 px-3 py-2 text-left font-mono text-xs">{data?.uploads}</p>
      <p className="mt-3 text-xs text-slate-500">انسخ الفولدر ده أو النسخة اللي بتنزّلها على فلاشة أو Google Drive كل فترة. الاسترجاع: <span dir="ltr" className="font-mono">node scripts/restore.js backups\اسم-الملف.json</span> من فولدر backend.</p>
    </Card>
  );
}

function Reset() {
  const [reset, r] = api.useResetDataMutation();
  const run = useRun();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ confirm: "", keep_master: true });
  const go = async () => { if (await run(reset(f), "اتمسحت البيانات، واتعملت نسخة احتياطية قبل المسح")) { setOpen(false); setF({ confirm: "", keep_master: true }); } };
  return (
    <Card title="بداية جديدة (مسح البيانات التجريبية)">
      <p className="mb-3 text-sm text-slate-600">قبل ما تبدأ بالبيانات الحقيقية: بيمسح كل القيود والفواتير والسندات والمرتبات والمرتجعات، ويسيب شجرة الحسابات والمستخدمين والإعدادات. البرنامج بيعمل نسخة احتياطية تلقائيًا قبل المسح.</p>
      <Button type="button" variant="danger" onClick={() => setOpen(true)}><Trash2 size={16} /> مسح البيانات والبدء من جديد</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="تأكيد مسح البيانات">
        <div className="grid gap-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <input type="checkbox" checked={f.keep_master} onChange={(e) => setF({ ...f, keep_master: e.target.checked })} className="h-4 w-4 accent-royal-600" />
            احتفظ بالعملاء والموردين والأصناف والموظفين والمندوبين (الكميات بتبقى صفر)
          </label>
          <Field label='اكتب كلمة "مسح" للتأكيد'><Input value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
          <Button variant="danger" disabled={f.confirm.trim() !== "مسح" || r.isLoading} onClick={go}>مسح نهائي</Button>
        </div>
      </Modal>
    </Card>
  );
}

export default function SettingsPage() {
  const { data } = api.useGetSettingsQuery();
  const { data: accounts } = api.useGetAccountsQuery();
  const [saveSettings, { isLoading }] = api.useSaveSettingsMutation();
  const run = useRun();
  const [form, setForm] = useState(null);
  useEffect(() => { if (data && !form) setForm(data); }, [data, form]);
  if (!form || !accounts) return <Loading />;

  const leaves = leafAccounts(accounts);
  const byCode = (c) => accounts.find((a) => a.code === c);
  const set = (p) => setForm({ ...form, ...p });
  const save = async (e) => {
    e.preventDefault();
    const maps = Object.fromEntries(ROLES.map(([k]) => [k, form["map_" + k] || null]));
    const ok = await run(saveSettings({ ...form, maps, lock_date: form.lock_date || "" }), "اتحفظت الإعدادات");
    // لو المدير غيّر اللغة الافتراضية، بنطبقها عليه هو كمان
    if (ok && (form.language || DEFAULT_LANG) !== getLang()) setLang(form.language || DEFAULT_LANG);
  };
  return (
    <div className="grid max-w-4xl gap-5">
    <form onSubmit={save} className="grid gap-5">
      <Card title="بيانات الشركة (بتظهر في رأس الفواتير والتقارير المطبوعة)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="اسم الشركة"><Input required value={form.company || ""} onChange={(e) => set({ company: e.target.value })} /></Field>
          <Field label="العملة الافتراضية">
            <Select data-no-tr value={form.currency_code || CURRENCIES.find((c) => c[1] === form.currency)?.[0] || ""}
              onChange={(e) => { const c = CURRENCIES.find((x) => x[0] === e.target.value); set({ currency_code: c[0], currency: c[1] }); }}>
              <option value="" disabled>—</option>
              {CURRENCIES.map(([code, , latin, names]) => <option key={code} value={code}>{names[getLang()] || names.en} ({latin === code ? code : `${code} ${latin}`})</option>)}
            </Select>
          </Field>
          <Field label="لغة البرنامج الافتراضية">
            <LangPicker variant="field" value={form.language || DEFAULT_LANG} onChange={(k) => set({ language: k })} />
          </Field>
          <Field label="العنوان"><Input value={form.address || ""} onChange={(e) => set({ address: e.target.value })} /></Field>
          <Field label="التليفون"><Input dir="ltr" value={form.phone || ""} onChange={(e) => set({ phone: e.target.value })} /></Field>
          <Field label="الرقم الضريبي / السجل التجاري"><Input dir="ltr" value={form.tax_no || ""} onChange={(e) => set({ tax_no: e.target.value })} /></Field>
        </div>
      </Card>
      <Card title="ضريبة القيمة المضافة والفاتورة الإلكترونية">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={form.vat_enabled === "1"} onChange={(e) => set({ vat_enabled: e.target.checked ? "1" : "0" })} className="h-4 w-4 accent-royal-600" />
            الشركة مسجلة في ضريبة القيمة المضافة (الفواتير تطلع ضريبية وبباركود)
          </label>
          <label className="flex items-start gap-2 rounded-xl border border-royal-100 bg-royal-50/50 p-3 text-sm font-semibold text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={form.einvoice_enabled !== "0"} onChange={(e) => set({ einvoice_enabled: e.target.checked ? "1" : "0" })} className="mt-0.5 h-4 w-4 accent-royal-600" />
            <span>تفعيل الفاتورة الإلكترونية (باركود QR على الفواتير الضريبية)<span className="block text-xs font-normal text-slate-500">لو شيلت العلامة، الفواتير هتطلع ضريبية عادي من غير الباركود.</span></span>
          </label>
          <Field label="نسبة الضريبة %"><Input dir="ltr" type="number" min="0" max="99" step="0.01" value={form.vat_rate ?? "15"} onChange={(e) => set({ vat_rate: e.target.value })} /></Field>
          <Field label="نسبة ضريبة الدخل %"><Input dir="ltr" type="number" min="0" max="99" step="0.01" value={form.income_tax_rate ?? ""} onChange={(e) => set({ income_tax_rate: e.target.value })} placeholder="22.5" /></Field>
          <p className="self-end text-xs text-slate-500">السعودية 15% · مصر 14% · الإمارات 5%. الرقم الضريبي للشركة بيتكتب فوق في بيانات الشركة، وهو إلزامي عشان الباركود.</p>
        </div>
        <p className="mt-3 text-xs text-slate-500">باركود الفاتورة متوافق مع متطلبات المرحلة الأولى للفوترة الإلكترونية في السعودية (QR فيه اسم البائع والرقم الضريبي والتاريخ والإجمالي والضريبة). الربط المباشر مع منصة "فاتورة" (المرحلة الثانية) محتاج تسجيل الشركة عند الهيئة.</p>
      </Card>
      <Card title="قواعد الاعتماد (الحماية من التلاعب)">
        <p className="mb-4 text-sm text-slate-600">أي عملية تتخطى القواعد دي من غير المدير، ميتنفذش غير بعد موافقتك من صفحة "طلبات الاعتماد". سيب الخانة فاضية عشان تقفل القاعدة.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2">
            <input type="checkbox" checked={form.approve_below_cost !== "0"} onChange={(e) => set({ approve_below_cost: e.target.checked ? "1" : "0" })} className="h-4 w-4 accent-royal-600" />
            البيع بأقل من التكلفة محتاج موافقة
          </label>
          <Field label="أقصى خصم من سعر البيع بدون موافقة %"><Input dir="ltr" type="number" min="0" max="100" step="0.1" value={form.approve_discount_pct ?? ""} onChange={(e) => set({ approve_discount_pct: e.target.value })} placeholder="مثلًا 10" /></Field>
          <Field label="أقصى سند صرف / تحويل بدون موافقة"><Input dir="ltr" type="number" min="0" step="0.01" value={form.approve_payment_amount ? form.approve_payment_amount / 100 : ""} onChange={(e) => set({ approve_payment_amount: e.target.value ? String(Math.round(parseFloat(e.target.value) * 100)) : "" })} placeholder="مثلًا 10000" /></Field>
          <Field label="أقصى مصروف بدون موافقة"><Input dir="ltr" type="number" min="0" step="0.01" value={form.approve_expense_amount ? form.approve_expense_amount / 100 : ""} onChange={(e) => set({ approve_expense_amount: e.target.value ? String(Math.round(parseFloat(e.target.value) * 100)) : "" })} placeholder="مثلًا 5000" /></Field>
        </div>
      </Card>
      <Card title="التنبيهات والواتساب">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="كود الدولة للواتساب"><Input dir="ltr" value={form.phone_cc ?? "966"} onChange={(e) => set({ phone_cc: e.target.value })} placeholder="966 السعودية · 20 مصر" /></Field>
          <Field label="مواعيد العمل من الساعة"><Input dir="ltr" type="number" min="0" max="23" value={form.work_start ?? "8"} onChange={(e) => set({ work_start: e.target.value })} /></Field>
          <Field label="إلى الساعة"><Input dir="ltr" type="number" min="1" max="24" value={form.work_end ?? "20"} onChange={(e) => set({ work_end: e.target.value })} /></Field>
        </div>
        <p className="mt-2 text-xs text-slate-500">أي عملية تتعمل برة مواعيد العمل بتظهر في تنبيهات المالك (الجرس اللي فوق).</p>
      </Card>
      <Card title="قفل الفترات">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الفترة مقفولة لحد تاريخ (ومحدش يقدر يسجل قبله)"><Input type="date" value={form.lock_date || ""} onChange={(e) => set({ lock_date: e.target.value })} /></Field>
          <p className="self-end text-sm text-slate-500">{form.lock_date ? <Badge tone="red">مقفول لحد {form.lock_date}</Badge> : "مفيش فترات مقفولة. بعد ما تطلّع قوايم شهر أو سنة اقفلها هنا."}</p>
        </div>
      </Card>
      <Card title="ربط الحسابات">
        <p className="mb-4 text-sm text-slate-600">الحسابات اللي البرنامج بيسجل عليها تلقائيًا. لو استوردت شجرة حسابات من برنامج قديم بأكواد مختلفة، اربط كل دور بالحساب المقابل في شجرتك.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          {ROLES.map(([k, label, type, code]) => {
            const def = byCode(code);
            return (
              <Field key={k} label={label}>
                <Select value={form["map_" + k] || ""} onChange={(e) => set({ ["map_" + k]: e.target.value })}>
                  <option value="">{def ? `الافتراضي: ${def.code} - ${def.name}` : `الافتراضي: ${code} (هيتعمل تلقائيًا لو مش موجود)`}</option>
                  {leaves.filter((a) => a.type === type).map((a) => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                </Select>
              </Field>
            );
          })}
        </div>
      </Card>
      <div><Button type="submit" disabled={isLoading}>حفظ الإعدادات</Button></div>
    </form>
      <Backups />
      <Reset />
    </div>
  );
}
