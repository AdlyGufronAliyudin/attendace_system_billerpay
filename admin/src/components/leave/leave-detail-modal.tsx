"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateRangeID, formatDateTimeID } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/providers/toast-provider";
import { leaveStatusLabel, leaveStatusVariant, leaveTypeLabel } from "./types";
import type { LeaveItem } from "./types";

function formatSize(bytes: number) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function Attachment({ leave }: { leave: LeaveItem }) {
  const [state, setState] = useState<{ url: string; error: string } | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    async function load() {
      try {
        const response = await apiFetch(`/leave-requests/${leave.id}/attachment`);
        if (!response.ok) throw new Error(await readError(response));
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (active) setState({ url: objectUrl, error: "" });
      } catch (error) {
        if (active) setState({ url: "", error: error instanceof Error ? error.message : "Gagal memuat bukti." });
      }
    }
    void load();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [leave.id]);

  const isPdf = leave.attachmentMime === "application/pdf";

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-slate-500">{leave.attachmentName} · {formatSize(leave.attachmentSize)}</p>
        {state?.url && (
          <a href={state.url} download={leave.attachmentName} className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-blue-600 hover:underline"><Download size={13} />Unduh</a>
        )}
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {!state ? (
          <p className="px-4 py-12 text-center text-sm text-slate-500">Memuat bukti...</p>
        ) : state.error ? (
          <p className="px-4 py-12 text-center text-sm text-red-600">{state.error}</p>
        ) : isPdf ? (
          <iframe src={state.url} title="Bukti izin" className="h-[52dvh] w-full bg-white" />
        ) : (
          <img src={state.url} alt="Bukti izin" className="mx-auto max-h-[52dvh] w-auto max-w-full object-contain" />
        )}
      </div>
    </div>
  );
}

export function LeaveDetailModal({ leave, onClose, onReviewed }: { leave: LeaveItem | null; onClose: () => void; onReviewed: () => void }) {
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState<"APPROVED" | "REJECTED" | null>(null);
  const [prevLeaveId, setPrevLeaveId] = useState(leave?.id);
  if (leave?.id !== prevLeaveId) {
    setPrevLeaveId(leave?.id);
    setNote("");
  }

  async function review(decision: "APPROVED" | "REJECTED") {
    if (!leave) return;
    if (decision === "REJECTED" && !note.trim()) {
      toast({ type: "error", title: "Alasan penolakan wajib diisi" });
      return;
    }
    setSubmitting(decision);
    try {
      const response = await apiFetch(`/leave-requests/${leave.id}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note: note.trim() || null }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: decision === "APPROVED" ? "Pengajuan disetujui" : "Pengajuan ditolak" });
      onReviewed();
    } catch (error) {
      toast({ type: "error", title: "Gagal memproses pengajuan", description: error instanceof Error ? error.message : "Silakan coba kembali." });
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

          <Attachment key={leave.id} leave={leave} />

          {leave.status === "PENDING" && (
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="block space-y-1.5 text-xs font-medium text-slate-600">Catatan <span className="font-normal text-slate-400">(wajib jika menolak)</span>
                <input maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} disabled={busy} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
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
