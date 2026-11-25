"use client";
import { useState } from "react";
import { api } from "@/store/store";
import { Badge, Button, Card, DataTable, Input, Modal, useCan, useRun } from "@/components/ui";
import { money } from "@/lib/format";

const STATUS = { pending: ["مستني الموافقة", "amber"], approved: ["اتوافق واتنفذ", "green"], rejected: ["مرفوض", "red"] };

export default function ApprovalsPage() {
  const can = useCan();
  const boss = can("approve");
  const { data } = api.useGetApprovalsQuery();
  const [approve, a] = api.useApproveMutation();
  const [reject, r] = api.useRejectMutation();
  const run = useRun();
  const [sel, setSel] = useState(null);
  const [note, setNote] = useState("");
  const decide = async (ok) => {
    if (await run((ok ? approve : reject)({ id: sel.id, note }), ok ? "اتوافق على الطلب واتنفذت العملية" : "اترفض الطلب")) { setSel(null); setNote(""); }
  };
  return (
    <Card title={boss ? "طلبات الاعتماد" : "طلباتي للاعتماد"} exportTitle="طلبات الاعتماد">
      <p className="mb-4 text-sm text-slate-500">{boss ? "العمليات اللي تخطت القواعد اللي حددتها في الإعدادات (خصم كبير، بيع تحت التكلفة، صرف مبلغ كبير). أول ما توافق، العملية بتتسجل باسم اللي طلبها." : "الطلبات اللي بعتها للمدير وحالتها."}</p>
      <DataTable rows={data} onRowClick={(x) => boss && x.status === "pending" && setSel(x)} empty="مفيش طلبات" columns={[
        { key: "id", label: "#" }, { key: "requested_at", label: "التاريخ", render: (x) => <span dir="ltr">{new Date(x.requested_at).toLocaleString("en-GB")}</span> },
        { key: "requested_by_name", label: "طلبها", render: (x) => <b>{x.requested_by_name}</b> },
        { key: "summary", label: "العملية" }, { key: "amount", label: "المبلغ", num: true, render: (x) => money(x.amount || 0) },
        { key: "reasons", label: "السبب", render: (x) => <span className="block max-w-xs whitespace-pre-line text-xs text-slate-600">{x.reasons}</span> },
        { key: "status", label: "الحالة", render: (x) => <Badge tone={STATUS[x.status][1]}>{STATUS[x.status][0]}</Badge> },
        { key: "decided", label: "القرار", render: (x) => (x.decided_by_name ? <span className="text-xs">{x.decided_by_name}{x.note ? `: ${x.note}` : ""}</span> : "") },
      ]} />
      <Modal open={!!sel} onClose={() => setSel(null)} title={`طلب اعتماد رقم ${sel?.id || ""}`}>
        {sel && (
          <div className="grid gap-4">
            <p className="font-bold text-navy-900">{sel.summary}</p>
            <p className="text-sm">طلبها: <b>{sel.requested_by_name}</b> · المبلغ: <b dir="ltr">{money(sel.amount || 0)}</b></p>
            <div className="whitespace-pre-line rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{sel.reasons}</div>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="ملاحظة (اختياري)" />
            <div className="flex gap-2">
              <Button onClick={() => decide(true)} disabled={a.isLoading || r.isLoading}>موافقة وتنفيذ</Button>
              <Button variant="danger" onClick={() => decide(false)} disabled={a.isLoading || r.isLoading}>رفض</Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
