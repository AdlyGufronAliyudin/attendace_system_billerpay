"use client";

import { useState } from "react";
import { Clock3, Pencil, RotateCcw, X } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/providers/toast-provider";
import { describeEntry } from "./slot-preview";
import type { DayEntry, EmployeeLite } from "./types";

export type DayTarget = { user: EmployeeLite; date: string; entry: DayEntry };

export function DayActionModal({
  open,
  target,
  onClose,
  onEditShift,
  onAssignOvertime,
  onChanged,
}: {
  open: boolean;
  target: DayTarget | null;
  onClose: () => void;
  onEditShift: () => void;
  onAssignOvertime: () => void;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  async function run(key: string, request: () => Promise<Response>, success: string, failure: string) {
    setBusy(key);
    try {
      const response = await request();
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: success });
      onChanged();
      onClose();
    } catch (error) {
      toast({ type: "error", title: failure, description: error instanceof Error ? error.message : "Silakan coba kembali." });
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
      title="Atur Jadwal Hari Ini"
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
                    <span className="tabular-nums text-slate-700"><Clock3 size={13} className="mr-1.5 inline align-[-2px] text-slate-400" />{overtime.startTime} – {overtime.endTime}</span>
                    <Button size="sm" variant="secondary" loading={busy === `ot-${overtime.id}`} disabled={Boolean(busy)} onClick={() => void run(`ot-${overtime.id}`, () => apiFetch(`/overtime/${overtime.id}/cancel`, { method: "PATCH" }), "Lembur dibatalkan", "Gagal membatalkan lembur")}><X size={13} />Batalkan</Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <Button onClick={onEditShift} disabled={Boolean(busy)}><Pencil size={15} />Edit Shift</Button>
            <Button variant="secondary" onClick={onAssignOvertime} disabled={Boolean(busy)}><Clock3 size={15} />Tugaskan Lembur</Button>
          </div>

          {entry.source === "ASSIGNMENT" && (
            <div className="border-t border-slate-100 pt-3">
              <Button
                variant="ghost"
                size="sm"
                loading={busy === "reset"}
                disabled={Boolean(busy)}
                onClick={() => void run("reset", () => apiFetch(`/schedules/assignments?${new URLSearchParams({ userId: String(target.user.id), date: target.date }).toString()}`, { method: "DELETE" }), "Jadwal dikembalikan ke template", "Gagal mengembalikan jadwal")}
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
