"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmployeeSelect } from "@/components/employees/employee-select";
import { SlotPreview } from "@/components/schedules/slot-preview";
import type { EmployeeLite } from "@/components/schedules/types";
import { useToast } from "@/providers/toast-provider";

export type OvertimePrefill = { user: EmployeeLite; date: string };

export function OvertimeFormModal({ open, prefill = null, fixedUser = null, onClose, onSaved }: { open: boolean; prefill?: OvertimePrefill | null; /** Mengunci pegawai, tanggal tetap bebas dipilih. */ fixedUser?: EmployeeLite | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [users, setUsers] = useState<EmployeeLite[]>([]);
  const [date, setDate] = useState(todayISO);
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("19:00");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (prefill) {
      setUsers([prefill.user]);
      setDate(prefill.date);
    } else if (fixedUser) {
      setUsers([fixedUser]);
    }
  }, [open, prefill, fixedUser]);

  const shownUser = prefill?.user ?? fixedUser;

  function reset() {
    setUsers([]);
    setDate(todayISO());
    setStartTime("17:00");
    setEndTime("19:00");
    setReason("");
  }

  function close() {
    if (saving) return;
    reset();
    onClose();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!users[0]) {
      toast({ type: "error", title: "Pegawai belum dipilih", description: "Pilih pegawai yang akan ditugaskan lembur." });
      return;
    }
    setSaving(true);
    try {
      const response = await apiFetch("/overtime", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: users[0].id, date, startTime, endTime, reason: reason.trim() }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: "Lembur berhasil ditugaskan" });
      reset();
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menugaskan lembur", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Tugaskan Lembur" description="Lembur hanya dapat ditugaskan oleh admin atau supervisor." width="max-w-lg" closeDisabled={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {shownUser ? (
          <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm"><p className="font-medium text-slate-800">{shownUser.nama}</p><p className="text-xs text-slate-500">{shownUser.employeeCode}{shownUser.jabatan ? ` · ${shownUser.jabatan.name}` : ""}</p></div>
        ) : (
          <EmployeeSelect label="Pegawai*" selected={users} onChange={setUsers} disabled={saving} />
        )}
        <label className="block space-y-1.5 text-xs font-medium text-slate-600">Tanggal*
          <input type="date" required value={date} disabled={Boolean(prefill) || saving} onChange={(event) => setDate(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
        </label>
        <SlotPreview userId={users[0]?.id ?? null} date={date} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1.5 text-xs font-medium text-slate-600">Jam mulai*
            <input type="time" required value={startTime} onChange={(event) => setStartTime(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
          </label>
          <label className="space-y-1.5 text-xs font-medium text-slate-600">Jam selesai*
            <input type="time" required value={endTime} onChange={(event) => setEndTime(event.target.value)} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
          </label>
        </div>
        {startTime && endTime && endTime <= startTime && <p className="text-xs text-slate-500">Jam selesai lebih awal dari jam mulai, lembur dihitung sampai hari berikutnya.</p>}
        <label className="block space-y-1.5 text-xs font-medium text-slate-600">Alasan*
          <input required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Contoh: Stock opname akhir bulan" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500" />
        </label>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" loading={saving}>Tugaskan</Button>
        </div>
      </form>
    </Modal>
  );
}
