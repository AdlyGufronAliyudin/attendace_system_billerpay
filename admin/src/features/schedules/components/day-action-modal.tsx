"use client";

import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import { overtimeApi } from "@/features/overtime/api/overtime-api";
import { toErrorMessage } from "@/shared/api/api-client";
import { useState } from "react";
import { ArrowLeftRight, Clock3, FileCheck2, Pencil, RotateCcw, X } from "lucide-react";
import { formatDateID } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { useToast } from "@/shared/providers/toast-provider";
import { describeEntry } from "@/features/schedules/components/slot-preview";
import type { DayEntry, EmployeeLite } from "@/features/schedules/types";

export type DayTarget = { user: EmployeeLite; date: string; entry: DayEntry };

export function DayActionModal({
  open,
  target,
  onClose,
  onEditShift,
  onAssignOvertime,
  onAddLeave,
  onSwap,
  onChanged,
}: {
  open: boolean;
  target: DayTarget | null;
  onClose: () => void;
  onEditShift: () => void;
  onAssignOvertime: () => void;
  onAddLeave: () => void;
  onSwap: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, request: () => Promise<unknown>, success: string, failure: string) {
    setBusy(key);
    try {
      await request();
      toast({ type: "success", title: success });
      onChanged();
      onClose();
    } catch (error) {
      toast({ type: "error", title: failure, description: toErrorMessage(error) });
    } finally {
      setBusy(null);
    }
  }

  const entry = target?.entry;
  const sourceLabel = entry?.source === "ASSIGNMENT" ? "Penugasan manual" : entry?.source === "TEMPLATE" ? `Template${entry.templateName ? ` · ${entry.templateName}` : ""}` : "Belum ada jadwal";

  return (
    <Modal
      open={open && Boolean(target)}
      onClose={() => !busy && onClose()}
      title="Atur Jadwal"
      description={target ? `${target.user.nama} · ${formatDateID(target.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` : undefined}
      width="max-w-md"
      closeDisabled={Boolean(busy)}
    >
      {target && entry && (
        <div className="space-y-4">
          <div className="space-y-1 rounded-lg bg-slate-50 px-3 py-2.5 text-sm">
            <p className="text-xs text-slate-500">Jadwal saat ini · {sourceLabel}</p>
            <p className="font-medium text-slate-800">{describeEntry(entry)}</p>
            {entry.note && <p className="text-xs text-slate-500">Catatan: {entry.note}</p>}
          </div>

          {entry.overtimes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600">Lembur ditugaskan</p>
              <ul className="space-y-1.5">
                {entry.overtimes.map((overtime) => (
                  <li key={overtime.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                    <span className="tabular-nums text-slate-700"><Clock3 size={13} className="mr-1.5 inline align-[-2px] text-slate-500" />{overtime.startTime} – {overtime.endTime}</span>
                    <Button size="sm" variant="secondary" loading={busy === `ot-${overtime.id}`} disabled={Boolean(busy)} onClick={() => void run(`ot-${overtime.id}`, () => overtimeApi.cancel(overtime.id), "Lembur dibatalkan", "Gagal membatalkan lembur")}><X size={13} />Batalkan</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <Button onClick={onEditShift} disabled={Boolean(busy)}><Pencil size={15} />Edit Shift</Button>
            <Button variant="secondary" onClick={onAssignOvertime} disabled={Boolean(busy) || Boolean(entry.leave)}><Clock3 size={15} />Tugaskan Lembur</Button>
            <Button variant="secondary" onClick={onAddLeave} disabled={Boolean(busy) || Boolean(entry.leave)}><FileCheck2 size={15} />Tambah Izin</Button>
            <Button variant="secondary" onClick={onSwap} disabled={Boolean(busy) || Boolean(entry.leave) || entry.source === "NONE"}><ArrowLeftRight size={15} />Tukar Shift</Button>
          </div>

          {entry.leave?.byAdmin && (
            <div className="border-t border-slate-100 pt-3">
              <Button variant="ghost" size="sm" loading={busy === "leave"} disabled={Boolean(busy)} onClick={() => void run("leave", () => leaveApi.removeByAdmin(entry.leave!.id), "Izin dibatalkan", "Gagal membatalkan izin")}>
                <X size={14} />Batalkan izin (seluruh rentang)
              </Button>
            </div>
          )}

          {entry.source === "ASSIGNMENT" && (
            <div className="border-t border-slate-100 pt-3">
              <Button
                variant="ghost"
                size="sm"
                loading={busy === "reset"}
                disabled={Boolean(busy)}
                onClick={() => void run("reset", () => schedulesApi.resetAssignment(target.user.id, target.date), "Jadwal dikembalikan ke template", "Gagal mengembalikan jadwal")}
              >
                <RotateCcw size={14} />Kembalikan ke template jabatan
              </Button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
