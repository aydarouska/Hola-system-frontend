"use client";
import { useEffect, useState } from "react";
import { Banknote, Pencil, Plus, Trash2 } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Empty, Field, Input, Loading, Modal, Select, Tabs, useCan, useRun , useUrlRecord } from "@/components/ui";
import { money, toCents, today } from "@/lib/format";

const STATUS = { draft: ["مسودة", "amber"], posted: ["مرحّل - لم يُصرف", "blue"], paid: ["مصروف", "green"] };
const cents = (v) => (v ? String(v / 100) : "");

function EmployeeForm({ emp, onDone }) {
  const [add, a] = api.useAddEmployeeMutation();
  const [upd, u] = api.useUpdateEmployeeMutation();
  const run = useRun();
  const [f, setF] = useState(emp?.id ? { ...emp, salary: cents(emp.salary), allowances: cents(emp.allowances), deductions: cents(emp.deductions), insurance_salary: cents(emp.insurance_salary), active: !!emp.active, insured: emp.insured !== 0 }
    : { name: "", job: "", phone: "", salary: "", allowances: "", deductions: "", insurance_salary: "", hired_at: "", active: true, insured: true });
  const set = (p) => setF({ ...f, ...p });
  const save = async (e) => {
    e.preventDefault();
    const body = { ...f, salary: toCents(f.salary), allowances: toCents(f.allowances), deductions: toCents(f.deductions), hired_at: f.hired_at || null,
      insurance_salary: f.insurance_salary === "" ? null : toCents(f.insurance_salary) };
    if (await run(emp?.id ? upd({ id: emp.id, ...body }) : add(body), "اتحفظت بيانات الموظف")) onDone();
  };
  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="الاسم"><Input required value={f.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="الوظيفة"><Input value={f.job || ""} onChange={(e) => set({ job: e.target.value })} /></Field>
        <Field label="الهاتف"><Input dir="ltr" value={f.phone || ""} onChange={(e) => set({ phone: e.target.value })} /></Field>
        <Field label="تاريخ التعيين"><Input type="date" value={f.hired_at || ""} onChange={(e) => set({ hired_at: e.target.value })} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="المرتب الأساسي"><Input dir="ltr" type="number" min="0" step="0.01" required value={f.salary} onChange={(e) => set({ salary: e.target.value })} /></Field>
        <Field label="البدلات الشهرية"><Input dir="ltr" type="number" min="0" step="0.01" value={f.allowances} onChange={(e) => set({ allowances: e.target.value })} /></Field>
        <Field label="استقطاعات ثابتة"><Input dir="ltr" type="number" min="0" step="0.01" value={f.deductions} onChange={(e) => set({ deductions: e.target.value })} placeholder="غير التأمينات" /></Field>
      </div>
      <div className="grid gap-4 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 sm:items-end">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <input type="checkbox" checked={f.insured} onChange={(e) => set({ insured: e.target.checked })} className="h-4 w-4 accent-royal-600" /> مشترك في التأمينات الاجتماعية
        </label>
        {f.insured && <Field label="الأجر التأميني (فاضي = المرتب الأساسي)"><Input dir="ltr" type="number" min="0" step="0.01" value={f.insurance_salary} onChange={(e) => set({ insurance_salary: e.target.value })} /></Field>}
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        <input type="checkbox" checked={f.active} onChange={(e) => set({ active: e.target.checked })} className="h-4 w-4 accent-royal-600" /> موظف نشط (يدخل في المسير)
      </label>
      <Button type="submit" disabled={a.isLoading || u.isLoading}>حفظ</Button>
    </form>
  );
}

function AdvanceForm({ employees, onDone }) {
  const { data: tre } = api.useGetTreasuryQuery(null);
  const [add, { isLoading }] = api.useAddAdvanceMutation();
  const run = useRun();
  const cash = tre?.accounts || [];
  const [f, setF] = useState({ employee_id: "", date: today(), amount: "", pay_account_id: "", memo: "" });
  const save = async (e) => {
    e.preventDefault();
    if (await run(add({ ...f, employee_id: +f.employee_id, amount: toCents(f.amount), pay_account_id: +(f.pay_account_id || cash[0]?.id) }), "اتسجلت السلفة")) onDone();
  };
  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="الموظف">
        <Select required value={f.employee_id} onChange={(e) => setF({ ...f, employee_id: e.target.value })}>
          <option value="">اختار</option>
          {employees.filter((x) => x.active).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="المبلغ"><Input dir="ltr" type="number" min="0.01" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="التاريخ"><Input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
      </div>
      <Field label="تُصرف من">
        <Select value={f.pay_account_id} onChange={(e) => setF({ ...f, pay_account_id: e.target.value })}>
          {cash.map((a) => <option key={a.id} value={a.id}>{a.name} (رصيد {money(a.balance)})</option>)}
        </Select>
      </Field>
      <Field label="ملاحظة"><Input value={f.memo} onChange={(e) => setF({ ...f, memo: e.target.value })} /></Field>
      <Button type="submit" disabled={isLoading}>حفظ السلفة</Button>
      <p className="text-xs text-slate-500">السلفة بتتخصم من مرتب الموظف في المسير الجاي (وتقدر تعدّل المبلغ المخصوم قبل الترحيل).</p>
    </form>
  );
}

function Payslip({ line, run: r, onClose }) {
  const title = `قسيمة راتب: ${line?.name || ""} - شهر ${r?.month || ""}`;
  return (
    <Modal open={!!line} onClose={onClose} title="قسيمة راتب" exportTitle={title}>
      {line && (
        <table className="w-full text-sm [&_td]:border-b [&_td]:border-slate-100 [&_td]:px-3 [&_td]:py-2.5"><tbody>
          <tr><td className="font-bold text-slate-500">الموظف</td><td className="font-bold">{line.name}</td></tr>
          <tr><td className="font-bold text-slate-500">الوظيفة</td><td>{line.job || "-"}</td></tr>
          <tr><td className="font-bold text-slate-500">الشهر</td><td>{r.month}</td></tr>
          <tr><td>المرتب الأساسي</td><td dir="ltr" className="text-start">{money(line.basic)}</td></tr>
          <tr><td>البدلات</td><td dir="ltr" className="text-start">{money(line.allowances)}</td></tr>
          <tr><td>مكافآت / إضافي</td><td dir="ltr" className="text-start">{money(line.bonus)}</td></tr>
          <tr className="bg-slate-50 font-bold"><td>إجمالي المستحق</td><td dir="ltr" className="text-start">{money(line.basic + line.allowances + line.bonus)}</td></tr>
          {line.insurance > 0 && <tr><td>التأمينات الاجتماعية (حصة الموظف)</td><td dir="ltr" className="text-start text-flag">{money(line.insurance)}</td></tr>}
          <tr><td>استقطاعات</td><td dir="ltr" className="text-start text-flag">{money(line.deductions)}</td></tr>
          <tr><td>خصم سلف</td><td dir="ltr" className="text-start text-flag">{money(line.advance)}</td></tr>
          <tr className="bg-royal-50 text-base font-extrabold"><td>صافي المرتب</td><td dir="ltr" className="text-start">{money(line.net)}</td></tr>
        </tbody></table>
      )}
      <div className="mt-12 hidden grid-cols-2 gap-10 text-center text-sm print:grid">
        <p className="border-t border-slate-400 pt-2">توقيع الموظف</p><p className="border-t border-slate-400 pt-2">توقيع المحاسب</p>
      </div>
    </Modal>
  );
}

function RunView({ id, onClose }) {
  const can = useCan();
  const { data: r } = api.useGetPayrollQuery(id, { skip: !id });
  const { data: tre } = api.useGetTreasuryQuery(null);
  const [updLine] = api.useUpdatePayrollLineMutation();
  const [post, p] = api.usePostPayrollMutation();
  const [pay, py] = api.usePayPayrollMutation();
  const [del] = api.useDeletePayrollMutation();
  const run = useRun();
  const [slip, setSlip] = useState(null);
  const [payF, setPayF] = useState({ pay_account_id: "", date: today() });
  const ok = r && r.id === id;
  const draft = ok && r.status === "draft", manage = can("payroll.manage");
  const cash = tre?.accounts || [];
  const sum = (k) => (ok ? r.lines.reduce((s, l) => s + l[k], 0) : 0);
  const edit = (l, k) => (e) => {
    const v = toCents(e.target.value);
    if (v !== l[k]) run(updLine({ id, line: l.id, [k]: v }));
  };
  const money0 = (l, k) => draft && manage
    ? <input key={l[k]} dir="ltr" type="number" min="0" step="0.01" defaultValue={cents(l[k])} onBlur={edit(l, k)}
      className="w-24 rounded border border-slate-300 px-2 py-1 text-left text-sm" />
    : money(l[k]);
  const title = ok ? `مسير رواتب شهر ${r.month}` : "مسير رواتب";

  return (
    <Modal open={!!id} onClose={onClose} wide title={title} exportTitle={ok ? title : null} exportSubtitle={ok ? STATUS[r.status][0] : ""}>
      {!ok ? <Loading /> : (
        <div className="grid gap-4">
          <div className="no-print flex flex-wrap items-center gap-3 text-sm">
            <Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge>
            {r.auto ? <Badge tone="gray">اتعمل تلقائي</Badge> : null}
            {r.entry_id && <span>قيد الاستحقاق رقم <b>{r.entry_id}</b></span>}
            {sum("company_insurance") > 0 && <span>حصة الشركة في التأمينات <b dir="ltr" data-no-tr>{money(sum("company_insurance"))}</b></span>}
            {r.pay_entry_id && <span>قيد الصرف رقم <b>{r.pay_entry_id}</b> من {r.pay_account}</span>}
          </div>
          <DataTable rows={r.lines} onRowClick={!draft ? setSlip : undefined} columns={[
            { key: "name", label: "الموظف", render: (l) => <span className="font-semibold">{l.name}</span> },
            { key: "basic", label: "الأساسي", num: true, render: (l) => money(l.basic) },
            { key: "allowances", label: "البدلات", num: true, render: (l) => money(l.allowances) },
            { key: "bonus", label: "مكافآت", num: true, render: (l) => money0(l, "bonus") },
            { key: "insurance", label: "تأمينات", num: true, render: (l) => money0(l, "insurance") },
            { key: "deductions", label: "استقطاعات", num: true, render: (l) => money0(l, "deductions") },
            { key: "advance", label: "خصم سلف", num: true, render: (l) => money0(l, "advance") },
            { key: "net", label: "الصافي", num: true, render: (l) => <b>{money(l.net)}</b> },
          ]} footer={
            <tfoot><tr className="bg-slate-50 font-bold">
              <td className="px-3 py-2.5">الإجمالي ({r.lines.length} موظف)</td>
              {["basic", "allowances", "bonus", "insurance", "deductions", "advance", "net"].map((k) => <td key={k} dir="ltr" className="px-3 py-2.5 text-left tabular-nums">{money(sum(k))}</td>)}
            </tr></tfoot>
          } />
          {draft && <p className="no-print text-xs text-slate-500">عدّل المكافآت والتأمينات والاستقطاعات وخصم السلف من الخانات، وبعدين دوس ترحيل. المسير المرحّل ميتعدلش. تقدر تنزّل المسير شيت إكسل من زر الإكسل فوق.</p>}
          {!draft && <p className="no-print text-xs text-slate-500">دوس على أي موظف عشان تطبع قسيمة راتبه.</p>}
          {manage && draft && (
            <div className="no-print flex flex-wrap gap-2">
              <Button disabled={p.isLoading} onClick={() => run(post(id), "اترحّل المسير واتسجل قيد الاستحقاق")}>ترحيل المسير</Button>
              <Button variant="danger" onClick={async () => { if (await run(del(id), "اتمسح المسير")) onClose(); }}><Trash2 size={16} /> مسح المسودة</Button>
            </div>
          )}
          {manage && r.status === "posted" && (
            <form className="no-print grid gap-3 rounded-xl border border-royal-100 bg-royal-50/60 p-4 sm:grid-cols-3 sm:items-end"
              onSubmit={(e) => { e.preventDefault(); run(pay({ id, pay_account_id: +(payF.pay_account_id || cash[0]?.id), date: payF.date }), "اتصرفت الرواتب"); }}>
              <Field label="الصرف من">
                <Select value={payF.pay_account_id} onChange={(e) => setPayF({ ...payF, pay_account_id: e.target.value })}>
                  {cash.map((a) => <option key={a.id} value={a.id}>{a.name} (رصيد {money(a.balance)})</option>)}
                </Select>
              </Field>
              <Field label="تاريخ الصرف"><Input type="date" value={payF.date} onChange={(e) => setPayF({ ...payF, date: e.target.value })} /></Field>
              <Button type="submit" disabled={py.isLoading}><Banknote size={16} /> صرف الصافي {money(sum("net"))}</Button>
            </form>
          )}
        </div>
      )}
      <Payslip line={slip} run={r} onClose={() => setSlip(null)} />
    </Modal>
  );
}

function PayrollSettings() {
  const { data } = api.useGetPayrollSettingsQuery();
  const [save, { isLoading }] = api.useSavePayrollSettingsMutation();
  const run = useRun();
  const [f, setF] = useState(null);
  useEffect(() => { if (data) setF(data); }, [data]);
  if (!f) return <Loading />;
  const set = (p) => setF({ ...f, ...p });
  const chk = (k) => ({ checked: f[k] === "1", onChange: (e) => set({ [k]: e.target.checked ? "1" : "0" }) });
  return (
    <form onSubmit={(e) => { e.preventDefault(); run(save(f), "اتحفظت إعدادات المرتبات"); }} className="grid max-w-3xl gap-5">
      <Card title="التأمينات الاجتماعية">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" {...chk("si_enabled")} className="h-4 w-4 accent-royal-600" /> خصم التأمينات الاجتماعية تلقائيًا في المسير</label>
        {f.si_enabled === "1" && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="نسبة الموظف % (بتتخصم من مرتبه)"><Input dir="ltr" type="number" min="0" max="99" step="0.01" value={f.si_employee_pct} onChange={(e) => set({ si_employee_pct: e.target.value })} /></Field>
            <Field label="نسبة الشركة % (مصروف على الشركة)"><Input dir="ltr" type="number" min="0" max="99" step="0.01" value={f.si_company_pct} onChange={(e) => set({ si_company_pct: e.target.value })} /></Field>
            <p className="text-xs text-slate-500 sm:col-span-2">النسب بتتحسب على الأجر التأميني لكل موظف (من بياناته). اكتب النسب المعمول بيها في بلدك وراجعها مع جهة التأمينات، لأنها بتتغير.</p>
          </div>
        )}
      </Card>
      <Card title="الاستحقاق الشهري التلقائي">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" {...chk("payroll_auto")} className="h-4 w-4 accent-royal-600" /> سجّل استحقاق المرتبات لوحده كل شهر</label>
        {f.payroll_auto === "1" && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="يوم الاستحقاق في الشهر"><Input dir="ltr" type="number" min="1" max="31" value={f.payroll_day} onChange={(e) => set({ payroll_day: e.target.value })} /></Field>
            <p className="self-end text-xs text-slate-500">في اليوم ده البرنامج بيعمل مسير الشهر بمرتبات الموظفين الحالية ويرحّله (قيد الاستحقاق). لو الشهر أقصر، بيتسجل آخر يوم فيه. الصرف بيفضل بإيدك من المسير.</p>
          </div>
        )}
      </Card>
      <Button type="submit" disabled={isLoading}>حفظ</Button>
    </form>
  );
}

export default function PayrollPage() {
  const can = useCan();
  const manage = can("payroll.manage");
  const [tab, setTab] = useState("runs");
  const { data: employees } = api.useGetEmployeesQuery();
  const { data: runs } = api.useGetPayrollsQuery();
  const { data: advances } = api.useGetAdvancesQuery();
  const [addRun, ar] = api.useAddPayrollMutation();
  const run = useRun();
  const [emp, setEmp] = useState(null);
  const [adv, setAdv] = useState(false);
  const [view, setView, closeView, recHref] = useUrlRecord();
  const [month, setMonth] = useState(today().slice(0, 7));

  const newRun = async () => { const r = await run(addRun({ month }), "اتعمل المسير كمسودة"); if (r?.id) setView(r.id); };

  return (
    <>
      <Tabs value={tab} onChange={setTab} tabs={[["runs", "مسيرات الرواتب"], ["employees", "الموظفون"], ["advances", "السلف"], ...(manage ? [["settings", "الإعدادات"]] : [])]} />
      {tab === "settings" && <PayrollSettings />}

      {tab === "runs" && (
        <Card title="مسيرات الرواتب" exportTitle="مسيرات الرواتب" actions={manage && (
          <div className="flex items-center gap-2">
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
            <Button onClick={newRun} disabled={ar.isLoading}><Plus size={16} /> مسير جديد</Button>
          </div>
        )}>
          <DataTable rows={runs} onRowClick={(r) => setView(r.id)} rowHref={(r) => recHref(r.id)} empty="لا توجد مسيرات لسه. ضيف الموظفين الأول وبعدين اعمل مسير الشهر." columns={[
            { key: "month", label: "الشهر", render: (r) => <b>{r.month}</b> }, { key: "employees", label: "عدد الموظفين", num: true },
            { key: "gross", label: "إجمالي المستحق", num: true, render: (r) => money(r.gross) },
            { key: "net", label: "الصافي", num: true, render: (r) => <b>{money(r.net)}</b> },
            { key: "status", label: "الحالة", render: (r) => <Badge tone={STATUS[r.status][1]}>{STATUS[r.status][0]}</Badge> },
          ]} />
        </Card>
      )}

      {tab === "employees" && (
        <Card title="الموظفون" exportTitle="بيانات الموظفين" actions={manage && <Button onClick={() => setEmp({})}><Plus size={16} /> موظف جديد</Button>}>
          {!employees ? <Loading /> : !employees.length ? <Empty text="مفيش موظفين لسه" /> : (
            <DataTable rows={employees} onRowClick={manage ? setEmp : undefined} columns={[
              { key: "name", label: "الاسم", render: (e) => <span className="font-semibold">{e.name}</span> }, { key: "job", label: "الوظيفة", render: (e) => e.job || "" },
              { key: "salary", label: "الأساسي", num: true, render: (e) => money(e.salary) },
              { key: "allowances", label: "البدلات", num: true, render: (e) => money(e.allowances) },
              { key: "deductions", label: "استقطاعات", num: true, render: (e) => money(e.deductions) },
              { key: "advance_balance", label: "سلف مفتوحة", num: true, render: (e) => (e.advance_balance ? <b className="text-flag">{money(e.advance_balance)}</b> : "-") },
              { key: "active", label: "الحالة", render: (e) => (e.active ? <Badge tone="green">نشط</Badge> : <Badge>موقوف</Badge>) },
              ...(manage ? [{ key: "edit", label: "", render: () => <Pencil size={15} className="text-slate-400" /> }] : []),
            ]} />
          )}
        </Card>
      )}

      {tab === "advances" && (
        <Card title="السلف" exportTitle="سلف الموظفين" actions={manage && <Button onClick={() => setAdv(true)}><Plus size={16} /> سلفة جديدة</Button>}>
          <DataTable rows={advances} empty="لا توجد سلف" columns={[
            { key: "date", label: "التاريخ" }, { key: "employee", label: "الموظف", render: (a) => <span className="font-semibold">{a.employee}</span> },
            { key: "pay_account", label: "صُرفت من" }, { key: "memo", label: "ملاحظة", render: (a) => a.memo || "" },
            { key: "amount", label: "المبلغ", num: true, render: (a) => <b>{money(a.amount)}</b> },
          ]} />
        </Card>
      )}

      <Modal open={!!emp} onClose={() => setEmp(null)} title={emp?.id ? `تعديل: ${emp.name}` : "موظف جديد"}>
        {emp && <EmployeeForm emp={emp} onDone={() => setEmp(null)} />}
      </Modal>
      <Modal open={adv} onClose={() => setAdv(false)} title="سلفة جديدة">
        {adv && <AdvanceForm employees={employees || []} onDone={() => setAdv(false)} />}
      </Modal>
      <RunView id={view} onClose={closeView} />
    </>
  );
}
