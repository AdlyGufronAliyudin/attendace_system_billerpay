"use client";

import { useState } from "react";
import { toErrorMessage } from "@/shared/api/api-client";
import { formatDateRangeID, formatDateTimeID } from "@/shared/lib/dates";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { useToast } from "@/shared/providers/toast-provider";
import { leaveStatusLabel, leaveStatusVariant, leaveTypeLabel } from "@/features/leave-requests/types";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import { LeaveAttachment } from "@/features/leave-requests/components/leave-attachment";
import type { LeaveDecision, LeaveItem } from "@/features/leave-requests/types";

export function LeaveDetailModal({ leave, onClose, onReviewed }: { leave: LeaveItem | null; onClose: () => void; onReviewed: () => void }) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState<LeaveDecision | null>(null);
  const [prevLeaveId, setPrevLeaveId] = useState(leave?.id);
  if (leave?.id !== prevLeaveId) {
    setPrevLeaveId(leave?.id);
    setNote("");
  }

  async function review(decision: LeaveDecision) {
    if (!leave) return;
    if (decision === "REJECTED" && !note.trim()) {
      toast({ type: "error", title: "Alasan penolakan wajib diisi" });
      return;
    }
    setSubmitting(decision);
    try {
      await leaveApi.review(leave.id, decision, note.trim() || null);
      toast({ type: "success", title: decision === "APPROVED" ? "Pengajuan disetujui" : "Pengajuan ditolak" });
      onReviewed();
    } catch (error) {
      toast({ type: "error", title: "Gagal memproses pengajuan", description: toErrorMessage(error) });
    } finally {
      setSubmitting(null);
    }
  }

  const busy = submitting !== null;

  return (
    <Modal open={Boolean(leave)} onClose={onClose} title="Detail Pengajuan Izin" description={leave ? `${leave.user.nama} · ${leave.user.employeeCode}` : undefined} width="max-w-2xl" closeDisabled={busy}>
      {leave && (
        <div className="space-y-4">
          <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-slate-500">Jenis</dt><dd className="mt-1 font-medium text-slate-800">{leaveTypeLabel[leave.type]}</dd></div>
            <div><dt className="text-xs text-slate-500">Status</dt><dd className="mt-1"><Badge variant={leaveStatusVariant[leave.status]}>{leaveStatusLabel[leave.status]}</Badge></dd></div>
            <div><dt className="text-xs text-slate-500">Tanggal izin</dt><dd className="mt-1 font-medium text-slate-800">{formatDateRangeID(leave.startDate, leave.endDate)}</dd></div>
            <div><dt className="text-xs text-slate-500">Diajukan</dt><dd className="mt-1 font-medium text-slate-800">{formatDateTimeID(leave.createdAt)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Alasan</dt><dd className="mt-1 whitespace-pre-wrap text-slate-800">{leave.reason}</dd></div>
            {leave.status !== "PENDING" && (
              <div className="sm:col-span-2"><dt className="text-xs text-slate-500">Diproses oleh</dt><dd className="mt-1 text-slate-800">{leave.reviewedBy?.nama ?? "-"}{leave.reviewedAt ? ` · ${formatDateTimeID(leave.reviewedAt)}` : ""}{leave.reviewNote ? <span className="mt-1 block text-slate-600">Catatan: {leave.reviewNote}</span> : null}</dd></div>
            )}
          </dl>

          {leave.attachmentName
            ? <LeaveAttachment key={leave.id} leave={leave} />
            : <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-500">Izin dicatat oleh admin tanpa lampiran.</p>}

          {leave.status === "PENDING" && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Catatan <span className="font-normal text-slate-500">(wajib jika menolak)</span>
                <input maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} disabled={busy} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-brand-500" />
              </label>
              <div className="flex justify-end gap-2">
                <Button variant="danger" onClick={() => void review("REJECTED")} loading={submitting === "REJECTED"} disabled={busy}>Tolak</Button>
                <Button onClick={() => void review("APPROVED")} loading={submitting === "APPROVED"} disabled={busy}>Setujui</Button>
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
