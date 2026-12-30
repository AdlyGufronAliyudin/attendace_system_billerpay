"use client";

import { useState } from "react";
import { toErrorMessage } from "@/shared/api/api-client";
import { TextField } from "@/shared/components/ui/text-field";
import { overtimeApi } from "@/features/overtime/api/overtime-api";
import { todayISO } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { EmployeeSelect } from "@/features/employees/components/employee-select";
import { SlotPreview } from "@/features/schedules/components/slot-preview";
import type { EmployeeLite } from "@/features/schedules/types";
import { useToast } from "@/shared/providers/toast-provider";

export type OvertimePrefill = { user: EmployeeLite; date: string };

export function OvertimeFormModal({ open, prefill = null, fixedUser = null, onClose, onSaved }: { open: boolean; prefill?: OvertimePrefill | null; /** Mengunci pegawai, tanggal tetap bebas dipilih. */ fixedUser?: EmployeeLite | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [users, setUsers] = useState<EmployeeLite[]>([]);
  const [date, setDate] = useState(todayISO);
  const [startTime, setStartTime] = useState("17:00");
  const [endTime, setEndTime] = useState("19:00");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const source = open ? prefill ?? fixedUser : null;
  const [prevSource, setPrevSource] = useState<typeof source>(null);
  if (source !== prevSource) {
    setPrevSource(source);
    if (open && prefill) {
      setUsers([prefill.user]);
      setDate(prefill.date);
    } else if (open && fixedUser) {
      setUsers([fixedUser]);
    }
  }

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
      await overtimeApi.createBulk({ userIds: users.map((user) => user.id), date, startTime, endTime, reason: reason.trim() });
      toast({ type: "success", title: "Lembur berhasil ditugaskan", description: users.length > 1 ? `${users.length} pegawai` : users[0].nama });
      reset();
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menugaskan lembur", description: toErrorMessage(error) });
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
          <EmployeeSelect label="Pegawai" required multiple selected={users} onChange={setUsers} disabled={saving} />
        )}
        <TextField label="Tanggal" required type="date" value={date} disabled={Boolean(prefill) || saving} onChange={(event) => setDate(event.target.value)} />
        {users.length <= 1 && <SlotPreview userId={users[0]?.id ?? null} date={date} />}
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Jam mulai" required type="time" value={startTime} onChange={(event) => setStartTime(event.target.value)} />
          <TextField label="Jam selesai" required type="time" value={endTime} onChange={(event) => setEndTime(event.target.value)} />
        </div>
        {startTime && endTime && endTime <= startTime && <p className="text-xs text-slate-500">Jam selesai lebih awal dari jam mulai, lembur dihitung sampai hari berikutnya.</p>}
        <TextField label="Alasan" required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Contoh: Stock opname akhir bulan" />
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" loading={saving}>Tugaskan</Button>
        </div>
      </form>
    </Modal>
  );
}
