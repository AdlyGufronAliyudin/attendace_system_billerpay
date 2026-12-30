"use client";

import { useState } from "react";
import { toErrorMessage } from "@/shared/api/api-client";
import { todayISO } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { TextField } from "@/shared/components/ui/text-field";
import { fieldClass } from "@/shared/components/ui/field-styles";
import { RequiredMark } from "@/shared/components/ui/required-mark";
import { useToast } from "@/shared/providers/toast-provider";
import { EmployeeSelect } from "@/features/employees/components/employee-select";
import { leaveApi } from "@/features/leave-requests/api/leave-api";
import { leaveTypeOptions } from "@/features/leave-requests/types";
import type { LeaveType } from "@/features/leave-requests/types";
import type { EmployeeLite } from "@/features/schedules/types";

export type LeavePrefill = { user: EmployeeLite; date: string };

/** Izin yang dicatat admin/supervisor dari kalender: langsung disetujui, tanpa lampiran. */
export function AdminLeaveModal({ open, prefill = null, fixedUser = null, onClose, onSaved }: { open: boolean; prefill?: LeavePrefill | null; fixedUser?: EmployeeLite | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [users, setUsers] = useState<EmployeeLite[]>([]);
  const [type, setType] = useState<LeaveType>("IZIN");
  const [startDate, setStartDate] = useState(todayISO);
  const [endDate, setEndDate] = useState(todayISO);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(false);
  const locked = prefill?.user ?? fixedUser;

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const date = prefill?.date ?? todayISO();
      setUsers(locked ? [locked] : []);
      setType("IZIN");
      setStartDate(date);
      setEndDate(date);
      setReason("");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (users.length === 0) {
      toast({ type: "error", title: "Pegawai belum dipilih", description: "Pilih pegawai yang izin." });
      return;
    }
    setSaving(true);
    try {
      await leaveApi.createByAdmin({ userIds: users.map((user) => user.id), type, startDate, endDate, reason: reason.trim() });
      toast({ type: "success", title: "Izin berhasil dicatat", description: `${users.length} pegawai` });
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal mencatat izin", description: toErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={() => !saving && onClose()} title="Tambah Izin" description="Izin dari admin langsung disetujui dan tampil di kalender." width="max-w-lg" closeDisabled={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {locked ? (
          <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm"><p className="font-medium text-slate-800">{locked.nama}</p><p className="text-xs text-slate-500">{locked.employeeCode}{locked.jabatan ? ` · ${locked.jabatan.name}` : ""}</p></div>
        ) : (
          <EmployeeSelect label="Pegawai" required multiple selected={users} onChange={setUsers} disabled={saving} />
        )}
        <label className="block space-y-1.5 text-xs font-medium text-slate-600">Jenis<RequiredMark />
          <select value={type} disabled={saving} onChange={(event) => setType(event.target.value as LeaveType)} className={fieldClass}>
            {leaveTypeOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField label="Tanggal mulai" required type="date" value={startDate} disabled={saving} onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} />
          <TextField label="Tanggal selesai" required type="date" min={startDate} value={endDate} disabled={saving} onChange={(event) => setEndDate(event.target.value)} />
        </div>
        <TextField label="Alasan" required minLength={3} maxLength={1000} value={reason} disabled={saving} onChange={(event) => setReason(event.target.value)} placeholder="Contoh: Acara keluarga" />
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" loading={saving}>Simpan Izin</Button>
        </div>
      </form>
    </Modal>
  );
}
