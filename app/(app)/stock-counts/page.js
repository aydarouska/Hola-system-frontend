"use client";
import { useState } from "react";
import { ClipboardList, Plus } from "lucide-react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Field, Input, Loading, Modal, useCan, useRun , useUrlRecord } from "@/components/ui";
import { cls, money, today } from "@/lib/format";

const STATUS = { draft: ["جاري الجرد", "amber"], submitted: ["مستني الاعتماد", "blue"], approved: ["اتعتمد واتسوّى", "green"], rejected: ["مرفوض", "red"] };

function CountView({ id, onClose }) {
  const can = useCan();
  const { data: s } = api.useGetCountQuery(id, { skip: !id });
  const [save, sv] = api.useSaveCountMutation();
  const [decide, d] = api.useDecideCountMutation();
  const run = useRun();
  const [qty, setQty] = useState({});
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  const ok = s && s.id === id;
  const edit = ok && s.status === "draft" && can("inventory.manage");
  const val = (l) => (qty[l.id] !== undefined ? qty[l.id] : l.counted_qty ?? "");
  const lines = ok ? s.lines.filter((l) => (l.name + l.sku).includes(q.trim())) : [];
  const diff = (l) => (val(l) === "" ? null : parseInt(val(l)) - l.system_qty);
  const total = ok ? s.lines.reduce((t, l) => { const x = diff(l); return t + (x ? x * l.cost : 0); }, 0) : 0;
  const body = (submit) => ({ id, submit, lines: s.lines.map((l) => ({ id: l.id, counted_qty: val(l) === "" ? null : parseInt(val(l)) })) });
  const title = ok ? `جرد المخزون رقم ${s.number} - ${s.date}` : "جرد";
  return (
    <Modal open={!!id} onClose={onClose} wide title={title} exportTitle={ok ? title : null} exportSubtitle={ok ? STATUS[s.status][0] : ""}>
      {!ok ? <Loading /> : (
        <div className="grid gap-4">
          <div className="no-print flex flex-wrap items-center gap-3">
            <Badge tone={STATUS[s.status][1]}>{STATUS[s.status][0]}</Badge>
            <Input className="max-w-xs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث عن صنف..." />
            <span className={cls("ms-auto rounded-xl px-3 py-1.5 text-sm font-bold", total < 0 ? "bg-flag-50 text-flag" : "bg-emerald-50 text-emerald-700")}>
              قيمة الفروق: <span dir="ltr">{money(total)}</span></span>
          </div>
          <DataTable rows={lines} columns={[
            { key: "sku", label: "الكود" }, { key: "name", label: "الصنف", render: (l) => <b>{l.name}</b> },
            { key: "system_qty", label: "رصيد النظام", num: true },
            { key: "counted", label: "المعدود فعلًا", num: true, render: (l) => (edit
              ? <input dir="ltr" type="number" min="0" step="1" value={val(l)} onChange={(e) => setQty({ ...qty, [l.id]: e.target.value })} className="w-24 rounded border border-slate-300 px-2 py-1 text-left" />
              : (l.counted_qty ?? "-")) },
            { key: "diff", label: "الفرق", num: true, render: (l) => { const x = diff(l); return x === null ? "" : <b className={x < 0 ? "text-flag" : x > 0 ? "text-emerald-600" : ""}>{x > 0 ? "+" + x : x}</b>; } },
            { key: "value", label: "قيمة الفرق", num: true, render: (l) => { const x = diff(l); return x ? money(x * l.cost) : ""; } },
          ]} />
          {edit && (
            <div className="no-print flex flex-wrap gap-2">
              <Button variant="outline" disabled={sv.isLoading} onClick={() => run(save(body(false)), "اتحفظ الجرد")}>حفظ (أكمل بعدين)</Button>
              <Button disabled={sv.isLoading} onClick={() => run(save(body(true)), "اتبعت الجرد للاعتماد")}>إرسال للاعتماد</Button>
              <p className="w-full text-xs text-slate-500">اكتب الكمية اللي لقيتها فعلًا في المخزن لكل صنف (حتى لو صفر). الفروق مش هتتسجل غير لما المدير يعتمدها.</p>
            </div>
          )}
          {s.status === "submitted" && can("approve") && (
            <div className="no-print grid gap-3 rounded-xl border border-royal-100 bg-royal-50/60 p-4">
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة (اختياري)" />
              <div className="flex gap-2">
                <Button disabled={d.isLoading} onClick={() => run(decide({ id, approve: true, note }), "اتعتمد الجرد واتسوّت الكميات")}>اعتماد وتسوية الفروق</Button>
                <Button variant="danger" disabled={d.isLoading} onClick={() => run(decide({ id, approve: false, note }), "اترفض الجرد")}>رفض</Button>
              </div>
              <p className="text-xs text-slate-500">الاعتماد بيعدّل كميات المخزن ويسجل قيد بقيمة العجز أو الزيادة على حساب "فروقات جرد المخزون".</p>
            </div>
          )}
          {s.status === "submitted" && !can("approve") && <p className="text-sm text-slate-500">الجرد مستني اعتماد المدير.</p>}
        </div>
      )}
    </Modal>
  );
}

export default function StockCountsPage() {
  const can = useCan();
  const { data } = api.useGetCountsQuery();
  const [add, a] = api.useAddCountMutation();
  const run = useRun();
  const [open, setOpen, closeOpen, recHref] = useUrlRecord();
  const [date, setDate] = useState(today());
  const start = async () => { const r = await run(add({ date }), "بدأ جرد جديد بكميات النظام الحالية"); if (r?.id) setOpen(r.id); };
  return (
    <Card title="جرد المخزون" exportTitle="عمليات جرد المخزون" actions={can("inventory.manage") && (
      <div className="flex items-center gap-2"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-40" />
        <Button onClick={start} disabled={a.isLoading}><Plus size={16} /> جرد جديد</Button></div>
    )}>
      <DataTable rows={data} onRowClick={(x) => setOpen(x.id)} rowHref={(x) => recHref(x.id)} empty="لسه مفيش جرد. ابدأ جرد جديد واكتب الكميات الفعلية." columns={[
        { key: "number", label: "رقم" }, { key: "date", label: "التاريخ" },
        { key: "status", label: "الحالة", render: (x) => <Badge tone={STATUS[x.status][1]}>{STATUS[x.status][0]}</Badge> },
        { key: "diffs", label: "أصناف فيها فرق", num: true },
        { key: "value", label: "قيمة الفروق", num: true, render: (x) => <b className={x.value < 0 ? "text-flag" : ""}>{money(x.value)}</b> },
        { key: "by", label: "بواسطة", render: (x) => x.created_by_name || "" }, { key: "dec", label: "اعتمد", render: (x) => x.decided_by_name || "" },
      ]} />
      <CountView id={open} onClose={closeOpen} />
    </Card>
  );
}
