"use client";
import { useState } from "react";
import { CircleCheck, Download, FileUp, TriangleAlert } from "lucide-react";
import { useDispatch } from "react-redux";
import { api, toast } from "@/store/store";
import { Badge, Button, Card, Field, Input, Select, Tabs } from "@/components/ui";
import { money, today } from "@/lib/format";
import { downloadTemplate, readExcel } from "@/lib/excel";

// أسماء الأعمدة المقبولة في ملفات الإكسل (عربي أو إنجليزي، والترتيب مش مهم)
const F = {
  accounts: {
    code: ["كود الحساب", "الكود", "رقم الحساب", "code", "account code"], name: ["اسم الحساب", "الاسم", "name", "account name"],
    type: ["النوع", "نوع الحساب", "type"], parent: ["كود الحساب الأب", "الحساب الأب", "كود الأب", "parent", "parent code"],
    is_cash: ["نقدية/بنك", "نقديه بنك", "نقدية", "cash"],
  },
  entries: {
    ref: ["رقم القيد", "القيد", "ref", "entry", "entry no"], date: ["التاريخ", "date"], account: ["كود الحساب", "الحساب", "account", "account code"],
    debit: ["مدين", "debit"], credit: ["دائن", "credit"], memo: ["البيان", "الوصف", "memo", "description"],
  },
  openAccounts: { code: ["كود الحساب", "الكود", "code"], debit: ["مدين", "debit"], credit: ["دائن", "credit"] },
  openContacts: { name: ["الاسم", "اسم العميل", "اسم المورد", "name"], type: ["النوع", "type"], phone: ["الهاتف", "التليفون", "phone"], balance: ["الرصيد", "الرصيد المستحق", "balance"] },
  openProducts: { sku: ["كود الصنف", "الكود", "sku", "code"], name: ["اسم الصنف", "الاسم", "name"], qty: ["الكمية", "qty"], cost: ["التكلفة", "سعر التكلفة", "cost"], price: ["سعر البيع", "السعر", "price"] },
};
const TEMPLATES = {
  accounts: ["نموذج شجرة الحسابات", ["كود الحساب", "اسم الحساب", "النوع", "كود الحساب الأب", "نقدية/بنك"],
    [["1", "الأصول", "أصول", "", ""], ["11", "الأصول المتداولة", "أصول", "1", ""], ["1101", "الخزنة الرئيسية", "أصول", "11", "نعم"], ["1102", "البنك الأهلي", "أصول", "11", "نعم"],
     ["2", "الالتزامات", "التزامات", "", ""], ["2101", "دائنون متنوعون", "التزامات", "2", ""], ["3", "حقوق الملكية", "حقوق ملكية", "", ""], ["3101", "رأس المال", "حقوق ملكية", "3", ""],
     ["4", "الإيرادات", "إيرادات", "", ""], ["4101", "إيراد خدمات", "إيرادات", "4", ""], ["5", "المصروفات", "مصروفات", "", ""], ["5101", "كهرباء ومياه", "مصروفات", "5", ""]],
    ["النوع واحد من: أصول، التزامات، حقوق ملكية، إيرادات، مصروفات.", "كود الحساب الأب: سيبه فاضي للحسابات الرئيسية.",
     "الحساب الرئيسي (اللي تحته حسابات) مينفعش يتسجل عليه قيود، القيود على الحسابات الفرعية بس.",
     "نقدية/بنك: اكتب نعم للخزن والبنوك عشان يظهروا في الخزينة والتحصيل.", "لو الكود موجود قبل كده في البرنامج، اسمه ونوعه بيتحدثوا."]],
  entries: ["نموذج القيود المحاسبية", ["رقم القيد", "التاريخ", "كود الحساب", "مدين", "دائن", "البيان"],
    [["1", "2025-01-01", "1102", 100000, "", "إيداع رأس المال"], ["1", "2025-01-01", "3101", "", 100000, ""],
     ["2", "2025-01-05", "5101", 1500, "", "فاتورة كهرباء يناير"], ["2", "2025-01-05", "1101", "", 1500, ""]],
    ["كل السطور اللي ليها نفس رقم القيد = قيد واحد، ولازم يكون متوازن (المدين = الدائن).",
     "لو سبت رقم القيد فاضي، السطر بيتحسب على القيد اللي فوقه.", "التاريخ: 2025-01-31 أو 31/01/2025.",
     "استورد شجرة الحسابات الأول، لأن كل كود حساب في الملف لازم يكون موجود.",
     "القيد اللي رقمه اتستورد قبل كده مش هيتستورد تاني (عشان متتكررش القيود)."]],
  openAccounts: ["نموذج أرصدة الحسابات الافتتاحية", ["كود الحساب", "مدين", "دائن"], [["1101", 25000, ""], ["1102", 150000, ""], ["3101", "", 175000]],
    ["أرصدة الحسابات في تاريخ بداية الشغل على البرنامج.", "الفرق بيتسجل تلقائيًا في حساب (أرصدة افتتاحية) ضمن حقوق الملكية.",
     "لو هترفع أرصدة العملاء والموردين والأصناف بالتفصيل، متكتبش هنا رصيد حساب العملاء أو الموردين أو المخزون."]],
  openContacts: ["نموذج أرصدة العملاء والموردين", ["الاسم", "النوع", "الهاتف", "الرصيد"], [["شركة النور للتجارة", "عميل", "0100000000", 12500], ["مؤسسة الأمل", "مورد", "", 8000]],
    ["النوع: عميل أو مورد.", "الرصيد: المبلغ المستحق (على العميل أو للمورد) بالموجب.", "العميل أو المورد الجديد بيتضاف تلقائيًا."]],
  openProducts: ["نموذج أرصدة المخزون", ["كود الصنف", "اسم الصنف", "الكمية", "التكلفة", "سعر البيع"], [["P-001", "صنف تجريبي", 100, 25, 40]],
    ["التكلفة = تكلفة الوحدة الواحدة.", "الصنف الجديد بيتضاف تلقائيًا، والموجود بتتحدث كميته وتكلفته (لو مالوش حركات)."]],
};
const template = (k) => downloadTemplate(...TEMPLATES[k]);

function Step({ n, title, children }) {
  return (
    <div className="flex gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-royal-600 text-sm font-bold text-white">{n}</span>
      <div className="min-w-0 flex-1"><p className="mb-2 font-bold text-navy-900">{title}</p>{children}</div>
    </div>
  );
}

function FilePick({ label, fields, value, onRows }) {
  const dispatch = useDispatch();
  const pick = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    try {
      const { rows, missing } = await readExcel(f, fields);
      if (!rows.length) throw new Error("الملف مفيهوش بيانات تحت صف العناوين");
      onRows({ name: f.name, rows, missing });
    } catch (err) { dispatch(toast(err.message, "error")); }
  };
  return (
    <div className="flex flex-wrap items-center gap-3">
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-royal-500 bg-royal-50 px-4 py-2.5 text-sm font-semibold text-royal-700 hover:bg-royal-100">
        <FileUp size={16} /> {label}
        <input type="file" accept=".xlsx" className="hidden" onChange={pick} />
      </label>
      {value && <span className="text-sm text-slate-600"><b>{value.name}</b> · {value.rows.length} سطر
        {value.missing.length > 0 && <span className="text-amber-600"> · أعمدة مش موجودة: {value.missing.join("، ")}</span>}</span>}
    </div>
  );
}

function Result({ res, lines }) {
  if (!res) return null;
  if (res.ok) return (
    <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
      <CircleCheck size={18} className="mt-0.5 shrink-0" />
      <div><p className="font-bold">{res.dryRun ? "الملف سليم ومفيهوش أخطاء. راجع الملخص ودوس استيراد." : "تم الاستيراد بنجاح ✓"}</p>
        <ul className="mt-1 list-disc ps-5">{lines.filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ul></div>
    </div>
  );
  return (
    <div className="rounded-xl border border-flag/30 bg-flag-50 p-4 text-sm">
      <p className="mb-2 flex items-center gap-2 font-bold text-flag"><TriangleAlert size={18} /> فيه {res.errors.length}{res.errors.length >= 200 ? "+" : ""} خطأ. صلّحهم في الملف وارفعه تاني (مفيش حاجة اتحفظت):</p>
      <div className="max-h-72 overflow-y-auto rounded-lg bg-white">
        <table className="w-full text-sm"><thead><tr className="text-slate-500"><th className="px-3 py-2 text-start">سطر في الإكسل</th><th className="px-3 py-2 text-start">المشكلة</th></tr></thead>
          <tbody>{res.errors.map((e, i) => <tr key={i} className="border-t border-slate-100"><td className="px-3 py-1.5" dir="ltr">{e.row || "-"}</td><td className="px-3 py-1.5">{e.msg}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}

function Preview({ rows, cols }) {
  if (!rows?.length) return null;
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold text-royal-700">معاينة أول 15 سطر من الملف</summary>
      <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full"><thead><tr className="bg-slate-50 text-slate-500">{cols.map(([k, l]) => <th key={k} className="px-3 py-2 text-start whitespace-nowrap">{l}</th>)}</tr></thead>
          <tbody>{rows.slice(0, 15).map((r, i) => <tr key={i} className="border-t border-slate-100">{cols.map(([k]) => <td key={k} className="px-3 py-1.5 whitespace-nowrap">{String(r[k] ?? "")}</td>)}</tr>)}</tbody></table>
      </div>
    </details>
  );
}

// استيراد بخطوتين: فحص (معاينة) ثم حفظ. الحفظ بيتعمل بس لو الفحص نجح بنفس الملف
function useTwoStep(mutation) {
  const [trigger, { isLoading }] = mutation();
  const dispatch = useDispatch();
  const [res, setRes] = useState(null);
  const go = async (body, dryRun) => {
    try {
      const r = await trigger({ ...body, dryRun }).unwrap();
      setRes(r);
      if (!dryRun && r.ok) dispatch(toast("تم الاستيراد بنجاح"));
    } catch (e) { dispatch(toast(e?.data?.error || "حصل خطأ. اتأكد إن السيرفر شغال", "error")); }
  };
  return { res, setRes, go, isLoading };
}

function AccountsImport() {
  const [file, setFile] = useState(null);
  const s = useTwoStep(api.useImportAccountsMutation);
  const r = s.res;
  return (
    <div className="grid gap-6">
      <Step n={1} title="نزّل النموذج واملاه بشجرة حساباتك (أو صدّرها من برنامجك القديم بنفس الأعمدة)">
        <Button variant="outline" onClick={() => template("accounts")}><Download size={16} /> تنزيل نموذج شجرة الحسابات</Button>
      </Step>
      <Step n={2} title="ارفع الملف">
        <FilePick label="اختار ملف الإكسل" fields={F.accounts} value={file} onRows={(f) => { setFile(f); s.setRes(null); s.go({ rows: f.rows }, true); }} />
        <div className="mt-3"><Preview rows={file?.rows} cols={[["code", "الكود"], ["name", "الاسم"], ["type", "النوع"], ["parent", "الأب"], ["is_cash", "نقدية"]]} /></div>
      </Step>
      <Step n={3} title="راجع واستورد">
        <div className="grid gap-3">
          <Result res={r} lines={r?.summary ? [`${r.summary.total} حساب في الملف`, `${r.summary.created} حساب جديد`, r.summary.updated ? `${r.summary.updated} حساب موجود هيتحدث اسمه وأبوه` : null] : []} />
          {r?.ok && r.dryRun && <Button className="w-fit" disabled={s.isLoading} onClick={() => s.go({ rows: file.rows }, false)}>استيراد {r.summary.total} حساب</Button>}
        </div>
      </Step>
    </div>
  );
}

function EntriesImport() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("posted");
  const s = useTwoStep(api.useImportEntriesMutation);
  const r = s.res;
  return (
    <div className="grid gap-6">
      <Step n={1} title="نزّل النموذج واملاه بالقيود (من أول السنة أو من أي فترة)">
        <Button variant="outline" onClick={() => template("entries")}><Download size={16} /> تنزيل نموذج القيود</Button>
      </Step>
      <Step n={2} title="اختار حالة القيود وارفع الملف">
        <div className="grid gap-3">
          <Field label="القيود المستوردة تتسجل" className="max-w-xs">
            <Select value={status} onChange={(e) => { setStatus(e.target.value); s.setRes(null); if (file) s.go({ rows: file.rows, status: e.target.value }, true); }}>
              <option value="posted">مرحّلة (تظهر في التقارير على طول)</option>
              <option value="draft">مسودة (تراجعها وترحّلها بنفسك)</option>
            </Select>
          </Field>
          <FilePick label="اختار ملف الإكسل" fields={F.entries} value={file} onRows={(f) => { setFile(f); s.setRes(null); s.go({ rows: f.rows, status }, true); }} />
          <Preview rows={file?.rows} cols={[["ref", "رقم القيد"], ["date", "التاريخ"], ["account", "الحساب"], ["debit", "مدين"], ["credit", "دائن"], ["memo", "البيان"]]} />
        </div>
      </Step>
      <Step n={3} title="راجع واستورد">
        <div className="grid gap-3">
          <Result res={r} lines={r?.summary ? [`${r.summary.entries} قيد (${r.summary.lines} سطر)`, `إجمالي المدين = إجمالي الدائن = ${money(r.summary.total)}`,
            r.summary.from && `الفترة من ${r.summary.from} إلى ${r.summary.to}`] : []} />
          {r?.ok && r.dryRun && <Button className="w-fit" disabled={s.isLoading} onClick={() => s.go({ rows: file.rows, status }, false)}>
            {s.isLoading ? "جاري الاستيراد..." : `استيراد ${r.summary.entries} قيد`}</Button>}
        </div>
      </Step>
    </div>
  );
}

function OpeningImport() {
  const [date, setDate] = useState(`${today().slice(0, 4)}-01-01`);
  const [files, setFiles] = useState({});
  const s = useTwoStep(api.useImportOpeningMutation);
  const r = s.res;
  const body = (f = files, d = date) => ({ date: d, accounts: f.accounts?.rows || [], contacts: f.contacts?.rows || [], products: f.products?.rows || [] });
  const setFile = (k) => (v) => { const next = { ...files, [k]: v }; setFiles(next); s.setRes(null); s.go(body(next), true); };
  const any = files.accounts || files.contacts || files.products;
  return (
    <div className="grid gap-6">
      <Step n={1} title="تاريخ الأرصدة الافتتاحية (أول يوم هتشتغل فيه على البرنامج)">
        <Input type="date" className="max-w-xs" value={date} onChange={(e) => { setDate(e.target.value); s.setRes(null); if (any) s.go(body(files, e.target.value), true); }} />
      </Step>
      <Step n={2} title="ارفع ملف واحد أو أكتر (كل واحد اختياري)">
        <div className="grid gap-4">
          {[["accounts", "openAccounts", "أرصدة الحسابات"], ["contacts", "openContacts", "أرصدة العملاء والموردين"], ["products", "openProducts", "أرصدة المخزون (الأصناف)"]].map(([k, t, l]) => (
            <div key={k} className="rounded-xl border border-slate-200 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-navy-900">{l}</p>
                <Button size="sm" variant="ghost" onClick={() => template(t)}><Download size={14} /> النموذج</Button>
              </div>
              <FilePick label="اختار الملف" fields={F[t]} value={files[k]} onRows={setFile(k)} />
            </div>
          ))}
        </div>
      </Step>
      <Step n={3} title="راجع واستورد">
        <div className="grid gap-3">
          <Result res={r} lines={r?.summary ? [r.summary.accounts && `${r.summary.accounts} حساب`,
            r.summary.contacts && `${r.summary.contacts} عميل ومورد (مستحق من العملاء ${money(r.summary.receivable)} · مستحق للموردين ${money(r.summary.payable)})`,
            r.summary.products && `${r.summary.products} صنف بتكلفة ${money(r.summary.inventory)}`, "الفرق بيتسجل في حساب (أرصدة افتتاحية) ضمن حقوق الملكية"] : []} />
          {r?.ok && r.dryRun && <Button className="w-fit" disabled={s.isLoading} onClick={() => s.go(body(), false)}>تسجيل الأرصدة الافتتاحية</Button>}
          <p className="text-xs text-slate-500">أرصدة العملاء والموردين بتتسجل كـ "فاتورة رصيد افتتاحي" لكل واحد، فتظهر في كشف الحساب وأعمار الديون وتقدر تحصّلها عادي.</p>
        </div>
      </Step>
    </div>
  );
}

export default function ImportPage() {
  const [tab, setTab] = useState("accounts");
  return (
    <Card title="النقل من برنامج قديم" actions={<Badge tone="blue">مفيش حاجة بتتحفظ إلا لو الملف كله سليم</Badge>}>
      <div className="mb-6"><Tabs value={tab} onChange={setTab} tabs={[["accounts", "1. شجرة الحسابات"], ["entries", "2. القيود المحاسبية"], ["opening", "أو: أرصدة افتتاحية"]]} /></div>
      <p className="mb-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
        <b>طريقتين للنقل:</b> يا تستورد الشجرة وبعدها كل القيود من أول السنة (فالتقارير تطلع كاملة للسنة كلها)، يا تستورد الشجرة وتسجل أرصدة افتتاحية في تاريخ معين وتكمل شغلك من بعده.
      </p>
      {tab === "accounts" && <AccountsImport />}
      {tab === "entries" && <EntriesImport />}
      {tab === "opening" && <OpeningImport />}
    </Card>
  );
}
