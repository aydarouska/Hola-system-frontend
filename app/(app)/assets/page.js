"use client";
import { useMemo, useState } from "react";
import { Building2, CalendarClock, Coins, Pencil, Play, Plus, Trash2, Warehouse, HandCoins } from "lucide-react";
import { useDispatch } from "react-redux";
import { api, toast } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, SearchInput, Select, Tabs, useCan, useRun , useUrlRecord } from "@/components/ui";
import { cls, leafAccounts, money, toCents, today } from "@/lib/format";

const STATUS = { active: ["بيتهلك", "blue"], done: ["اتهلك بالكامل", "gray"], disposed: ["اتباع / اتستبعد", "red"] };
const METHOD = { straight: "القسط الثابت", declining: "القسط المتناقص" };
const FUND = { cash: "اتدفع من خزنة أو بنك", payable: "آجل (على حساب الموردين)", opening: "أصل قديم (رصيد افتتاحي)", none: "متسجل قبل كده في الحسابات (من غير قيد)" };
const cents = (v) => (v ? String(v / 100) : "");

function Kpi({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        <span className={cls("grid h-10 w-10 place-items-center rounded-xl", tone)}><Icon size={19} /></span>
      </div>
      <div className="mt-2 text-2xl font-extrabold text-navy-900" dir="ltr" data-no-tr>{value}</div>
    </div>
  );
}

function AssetForm({ item, cats, onDone }) {
  const { data: accounts = [] } = api.useGetAccountsQuery();
  const { data: tre } = api.useGetTreasuryQuery(null);
  const [add, a] = api.useAddAssetMutation();
  const [upd, u] = api.useUpdateAssetMutation();
  const run = useRun();
  const edit = !!item.id, locked = edit && item.depreciated > 0;
  const cash = tre?.accounts || [];
  const assetAccs = leafAccounts(accounts).filter((x) => x.type === "asset" && !x.is_cash);
  const [f, setF] = useState(edit
    ? { ...item, cost: cents(item.cost), salvage: cents(item.salvage), opening_dep: cents(item.opening_dep), life_years: String(+(item.life_months / 12).toFixed(2)), rate: String(item.rate) }
    : { name: "", category: "vehicles", purchase_date: today(), start_date: "", cost: "", salvage: "", method: "straight", rate: "20", life_years: "5",
      funding: "cash", pay_account_id: "", asset_account_id: "", opening_dep: "", location: "", serial_no: "", note: "" });
  const set = (p) => setF({ ...f, ...p });
  // النسبة والعمر مربوطين ببعض: القسط الثابت النسبة = 100 ÷ العمر، والمتناقص الضعف (قابلة للتعديل)
  const setLife = (y) => { const n = parseFloat(y); set({ life_years: y, ...(n > 0 ? { rate: String(+((f.method === "declining" ? 200 : 100) / n).toFixed(2)) } : {}) }); };
  const setRate = (r) => { const n = parseFloat(r); set({ rate: r, ...(n > 0 && f.method === "straight" ? { life_years: String(+(100 / n).toFixed(2)) } : {}) }); };
  const setCat = (c) => { const p = cats[c]?.[1]; set({ category: c, ...(p && !locked ? { rate: String(p), life_years: String(+(100 / p).toFixed(2)), method: "straight" } : {}) }); };
  const setMethod = (m) => { const y = parseFloat(f.life_years) || 5; set({ method: m, rate: String(+((m === "declining" ? 200 : 100) / y).toFixed(2)) }); };
  const cost = toCents(f.cost), salvage = toCents(f.salvage), opening = toCents(f.opening_dep);
  const monthly = f.method === "straight" && parseFloat(f.rate) > 0 ? Math.round((cost - salvage) * parseFloat(f.rate) / 1200) : null;

  const submit = async (e) => {
    e.preventDefault();
    const body = { ...f, cost, salvage, opening_dep: opening, rate: parseFloat(f.rate), life_years: parseFloat(f.life_years), start_date: f.start_date || f.purchase_date,
      pay_account_id: f.funding === "cash" ? +(f.pay_account_id || cash[0]?.id) : null, asset_account_id: f.asset_account_id ? +f.asset_account_id : null };
    if (await run(edit ? upd({ id: item.id, ...body }) : add(body), edit ? "اتعدّل الأصل" : "اتضاف الأصل واتسجل قيد الشراء")) onDone();
  };
  return (
    <form onSubmit={submit} className="grid gap-5">
      <section className="grid gap-4 sm:grid-cols-2">
        <Field label="اسم الأصل *"><Input required autoFocus value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="مثال: سيارة توزيع تويوتا" /></Field>
        <Field label="الفئة">
          <Select value={f.category} onChange={(e) => setCat(e.target.value)}>
            {Object.entries(cats).map(([k, [l, r]]) => <option key={k} value={k}>{l} ({r}% سنويًا)</option>)}
          </Select>
        </Field>
        <Field label="الموقع / القسم"><Input value={f.location || ""} onChange={(e) => set({ location: e.target.value })} placeholder="الفرع الرئيسي" /></Field>
        <Field label="الرقم التسلسلي / رقم اللوحة"><Input dir="ltr" value={f.serial_no || ""} onChange={(e) => set({ serial_no: e.target.value })} /></Field>
      </section>

      <section className="grid gap-4 rounded-2xl border border-slate-200 p-4 sm:grid-cols-3">
        <h3 className="font-bold text-navy-900 sm:col-span-3">الشراء والتكلفة</h3>
        <Field label="تاريخ الشراء *"><Input type="date" required disabled={edit} value={f.purchase_date} onChange={(e) => set({ purchase_date: e.target.value })} /></Field>
        <Field label="تكلفة الشراء *"><Input dir="ltr" type="number" min="0.01" step="0.01" required disabled={edit} value={f.cost} onChange={(e) => set({ cost: e.target.value })} /></Field>
        <Field label="قيمة الخردة (في آخر العمر)"><Input dir="ltr" type="number" min="0" step="0.01" disabled={locked} value={f.salvage} onChange={(e) => set({ salvage: e.target.value })} placeholder="0" /></Field>
        {!edit && <>
          <Field label="طريقة الشراء" className="sm:col-span-2">
            <Select value={f.funding} onChange={(e) => set({ funding: e.target.value })}>{Object.entries(FUND).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          </Field>
          {f.funding === "cash" && (
            <Field label="اتدفع من">
              <Select value={f.pay_account_id} onChange={(e) => set({ pay_account_id: e.target.value })}>
                {cash.map((x) => <option key={x.id} value={x.id}>{x.name} (رصيد {money(x.balance)})</option>)}
              </Select>
            </Field>
          )}
          {f.funding === "opening" && (
            <Field label="الإهلاك اللي اتسجل قبل كده"><Input dir="ltr" type="number" min="0" step="0.01" value={f.opening_dep} onChange={(e) => set({ opening_dep: e.target.value })} /></Field>
          )}
          <Field label="حساب الأصل في الشجرة" className="sm:col-span-3">
            <Select value={f.asset_account_id} onChange={(e) => set({ asset_account_id: e.target.value })}>
              <option value="">الأصول الثابتة (الافتراضي)</option>
              {assetAccs.map((x) => <option key={x.id} value={x.id}>{x.code} - {x.name}</option>)}
            </Select>
          </Field>
        </>}
      </section>

      <section className="grid gap-4 rounded-2xl border border-slate-200 p-4 sm:grid-cols-4">
        <h3 className="font-bold text-navy-900 sm:col-span-4">الإهلاك {locked && <span className="text-xs font-normal text-amber-600">(اتسجل إهلاك، فالبيانات دي مقفولة)</span>}</h3>
        <Field label="طريقة الإهلاك">
          <Select value={f.method} disabled={locked} onChange={(e) => setMethod(e.target.value)}>{Object.entries(METHOD).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
        </Field>
        <Field label="العمر الافتراضي (سنين)"><Input dir="ltr" type="number" min="0.1" step="0.1" required disabled={locked} value={f.life_years} onChange={(e) => setLife(e.target.value)} /></Field>
        <Field label="نسبة الإهلاك السنوية %"><Input dir="ltr" type="number" min="0.01" max="100" step="0.01" required disabled={locked} value={f.rate} onChange={(e) => setRate(e.target.value)} /></Field>
        <Field label="يبدأ الإهلاك من"><Input type="date" disabled={locked} value={f.start_date || f.purchase_date} onChange={(e) => set({ start_date: e.target.value })} /></Field>
        <p className="text-xs leading-relaxed text-slate-500 sm:col-span-4">
          {f.method === "straight"
            ? <>القسط الثابت: نفس المبلغ كل شهر{monthly ? <> (حوالي <b dir="ltr" data-no-tr>{money(monthly)}</b> شهريًا)</> : null}. </>
            : <>القسط المتناقص: النسبة بتتحسب على القيمة الدفترية، فالقسط بيقل كل شهر، وبيتحول للقسط الثابت لما يبقى أكبر. </>}
          أول شهر بيتحسب بعدد الأيام من تاريخ البداية، والإهلاك بيتسجل بقيد تلقائي آخر كل شهر.
        </p>
      </section>
      <Field label="ملاحظات"><Input value={f.note || ""} onChange={(e) => set({ note: e.target.value })} /></Field>
      <Button type="submit" disabled={a.isLoading || u.isLoading}>{edit ? "حفظ التعديل" : "إضافة الأصل"}</Button>
    </form>
  );
}

function DisposeForm({ asset, onDone }) {
  const { data: tre } = api.useGetTreasuryQuery(null);
  const [dispose, { isLoading }] = api.useDisposeAssetMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const cash = tre?.accounts || [];
  const [f, setF] = useState({ type: "sell", date: today(), amount: "", cash_account_id: "", note: "" });
  const submit = async (e) => {
    e.preventDefault();
    const r = await run(dispose({ id: asset.id, ...f, amount: toCents(f.amount), cash_account_id: +(f.cash_account_id || cash[0]?.id) }));
    if (r) { dispatch(toast(r.gain > 0 ? `اتقفل الأصل بربح ${money(r.gain)}` : r.gain < 0 ? `اتقفل الأصل بخسارة ${money(-r.gain)}` : "اتقفل الأصل")); onDone(); }
  };
  return (
    <form onSubmit={submit} className="grid gap-4">
      <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">القيمة الدفترية الحالية: <b dir="ltr" data-no-tr>{money(asset.book)}</b>. البرنامج هيسجل إهلاك الشهور اللي خلصت الأول، وبعدين يقفل الأصل ويحسب الربح أو الخسارة لوحده.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="نوع العملية">
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="sell">بيع</option><option value="scrap">استبعاد (تلف / خردة / سرقة)</option></Select>
        </Field>
        <Field label="التاريخ"><Input type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        {f.type === "sell" && <>
          <Field label="ثمن البيع"><Input dir="ltr" type="number" min="0" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="اتحصّل في">
            <Select value={f.cash_account_id} onChange={(e) => setF({ ...f, cash_account_id: e.target.value })}>{cash.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
          </Field>
        </>}
      </div>
      <Field label="ملاحظة"><Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
      <Button type="submit" variant="danger" disabled={isLoading}>{f.type === "sell" ? "تسجيل البيع" : "تسجيل الاستبعاد"}</Button>
    </form>
  );
}

function AssetView({ id, cats, onClose, onEdit }) {
  const can = useCan();
  const { data: a } = api.useGetAssetQuery(id, { skip: !id });
  const [del] = api.useDeleteAssetMutation();
  const run = useRun();
  const [disp, setDisp] = useState(false);
  const ok = a && a.id === id, manage = can("assets.manage");
  return (
    <Modal open={!!id} onClose={onClose} wide title={ok ? `${a.name} (${a.code})` : "الأصل"} exportTitle={ok ? `جدول إهلاك: ${a.name} (${a.code})` : null}>
      {!ok ? <Loading /> : (
        <div className="grid gap-4">
          <div className="grid gap-3 text-sm sm:grid-cols-4">
            {[["التكلفة", money(a.cost)], ["مجمع الإهلاك", money(a.accumulated)], ["القيمة الدفترية", money(a.book)], ["الخردة", money(a.salvage)]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-slate-50 p-3"><div className="text-xs text-slate-500">{l}</div><b dir="ltr" data-no-tr className="text-navy-900">{v}</b></div>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            <span><Badge tone={STATUS[a.status][1]}>{STATUS[a.status][0]}</Badge></span>
            <span>{a.category_label}</span><span>{METHOD[a.method]} · <span dir="ltr" data-no-tr>{a.rate}%</span></span>
            <span>العمر <span data-no-tr>{+(a.life_months / 12).toFixed(2)}</span> سنة</span>
            <span>اشترى في <span data-no-tr>{a.purchase_date}</span></span>
            {a.location && <span>{a.location}</span>}
            {a.disposed_at && <span className="text-flag">{a.disposal_type === "sell" ? "اتباع" : "اتستبعد"} في <span data-no-tr>{a.disposed_at}</span></span>}
          </div>
          {a.last_error && <p className="rounded-xl bg-flag-50 p-3 text-sm text-flag">آخر محاولة تسجيل إهلاك فشلت: {a.last_error}</p>}
          <h3 className="font-bold text-navy-900">جدول الإهلاك</h3>
          <div className="max-h-96 overflow-auto rounded-xl border border-slate-200">
            <DataTable rows={a.board} columns={[
              { key: "month", label: "الشهر", render: (r) => <span data-no-tr>{r.month}</span> },
              { key: "amount", label: "قسط الإهلاك", num: true, render: (r) => money(r.amount) },
              { key: "accumulated", label: "المجمع", num: true, render: (r) => money(r.accumulated) },
              { key: "book", label: "القيمة الدفترية", num: true, render: (r) => money(r.book) },
              { key: "posted", label: "الحالة", render: (r) => (r.posted ? <Badge tone="green">اتسجل{r.entry_id ? <> · قيد <span data-no-tr>{r.entry_id}</span></> : null}</Badge> : a.status === "disposed" ? <Badge>اتلغى</Badge> : <Badge tone="amber">مجدول</Badge>) },
            ]} />
          </div>
          {manage && a.status !== "disposed" && (
            <div className="no-print flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => onEdit(a)}><Pencil size={16} />تعديل</Button>
              <Button variant="danger" onClick={() => setDisp(true)}><HandCoins size={16} />بيع / استبعاد</Button>
              {!a.depreciated && <Button variant="ghost" onClick={async () => { if (await run(del(a.id), "اتحذف الأصل واتلغى قيد شرائه")) onClose(); }}><Trash2 size={16} />حذف</Button>}
            </div>
          )}
        </div>
      )}
      <Modal open={disp} onClose={() => setDisp(false)} title={ok ? `بيع أو استبعاد: ${a.name}` : ""}>{disp && ok && <DisposeForm asset={a} onDone={() => setDisp(false)} />}</Modal>
    </Modal>
  );
}

export default function AssetsPage() {
  const can = useCan();
  const { data } = api.useGetAssetsQuery();
  const [dep, d] = api.useDepreciateAssetsMutation();
  const run = useRun();
  const dispatch = useDispatch();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("active");
  const [form, setForm] = useState(null);
  const [view, setView, closeView, recHref] = useUrlRecord();
  const rows = useMemo(() => (data?.assets || []).filter((a) => (tab === "all" || (tab === "active" ? a.status !== "disposed" : a.status === "disposed"))
    && `${a.code} ${a.name} ${a.location || ""} ${a.serial_no || ""}`.includes(q.trim())), [data, q, tab]);
  if (!data) return <Loading />;
  const live = data.assets.filter((a) => a.status !== "disposed");
  const sum = (k) => live.reduce((s, a) => s + a[k], 0);
  const manage = can("assets.manage");

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Warehouse} label="عدد الأصول" value={live.length} tone="bg-royal-50 text-royal-600" />
        <Kpi icon={Coins} label="إجمالي التكلفة" value={money(sum("cost"))} tone="bg-amber-50 text-amber-600" />
        <Kpi icon={CalendarClock} label="مجمع الإهلاك" value={money(sum("accumulated"))} tone="bg-flag-50 text-flag" />
        <Kpi icon={Building2} label="صافي القيمة الدفترية" value={money(sum("book"))} tone="bg-emerald-50 text-emerald-600" />
      </div>
      <Card title="سجل الأصول الثابتة" exportTitle="سجل الأصول الثابتة" actions={manage && (
        <>
          <Button variant="outline" disabled={d.isLoading} onClick={async () => { const x = await run(dep()); if (x) dispatch(toast(x.created ? `اتسجل ${x.created} قسط إهلاك` : "مفيش إهلاك مستحق دلوقتي")); }}><Play size={16} />تسجيل الإهلاك المستحق</Button>
          <Button onClick={() => setForm({})}><Plus size={16} />أصل جديد</Button>
        </>
      )}>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="min-w-64 flex-1"><SearchInput value={q} onChange={setQ} placeholder="بحث بالكود أو الاسم أو الموقع..." /></div>
          <Tabs value={tab} onChange={setTab} tabs={[["active", "الأصول الحالية"], ["disposed", "المباعة والمستبعدة"], ["all", "الكل"]]} />
        </div>
        <DataTable rows={rows} onRowClick={(a) => setView(a.id)} rowHref={(a) => recHref(a.id)} empty="مفيش أصول. ضيف أول أصل (سيارة، مبنى، أجهزة...) والإهلاك هيتحسب ويتسجل لوحده." columns={[
          { key: "code", label: "الكود", render: (a) => <span className="font-mono text-xs" data-no-tr>{a.code}</span> },
          { key: "name", label: "الأصل", render: (a) => <div><b className="text-navy-900">{a.name}</b><div className="text-xs text-slate-400">{a.category_label}{a.location ? ` · ${a.location}` : ""}</div></div> },
          { key: "purchase_date", label: "تاريخ الشراء", render: (a) => <span data-no-tr>{a.purchase_date}</span> },
          { key: "method", label: "الطريقة", render: (a) => <span className="text-xs">{METHOD[a.method]} <span dir="ltr" data-no-tr>{a.rate}%</span></span> },
          { key: "cost", label: "التكلفة", num: true, render: (a) => money(a.cost) },
          { key: "accumulated", label: "مجمع الإهلاك", num: true, render: (a) => money(a.accumulated) },
          { key: "book", label: "القيمة الدفترية", num: true, render: (a) => <b>{money(a.book)}</b> },
          { key: "status", label: "الحالة", render: (a) => <Badge tone={a.last_error ? "red" : STATUS[a.status][1]}>{a.last_error ? "فيه مشكلة" : STATUS[a.status][0]}</Badge> },
        ]} />
        <p className="mt-3 text-xs text-slate-400">الإهلاك بيتسجل تلقائيًا آخر كل شهر وهو شغال، ولو البرنامج كان مقفول كذا شهر بيسجلهم كلهم أول ما يشتغل. دوس على أي أصل عشان تشوف جدول إهلاكه.</p>
      </Card>
      {data.summary.length > 0 && (
        <Card title="ملخص حسب الفئة" exportTitle="ملخص الأصول الثابتة حسب الفئة">
          <DataTable rows={data.summary} columns={[
            { key: "category", label: "الفئة", render: (r) => <b>{r.category}</b> }, { key: "count", label: "العدد", num: true },
            { key: "cost", label: "التكلفة", num: true, render: (r) => money(r.cost) }, { key: "accumulated", label: "مجمع الإهلاك", num: true, render: (r) => money(r.accumulated) },
            { key: "book", label: "القيمة الدفترية", num: true, render: (r) => <b>{money(r.book)}</b> },
          ]} />
        </Card>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} wide title={form?.id ? `تعديل: ${form.name}` : "أصل ثابت جديد"}>
        {form && <AssetForm item={form} cats={data.categories} onDone={() => setForm(null)} />}
      </Modal>
      <AssetView id={view} cats={data.categories} onClose={closeView} onEdit={(a) => { closeView(); setForm(a); }} />
    </div>
  );
}
