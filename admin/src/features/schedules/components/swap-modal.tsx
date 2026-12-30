"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";
import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { toErrorMessage } from "@/shared/api/api-client";
import { useState } from "react";
import { ArrowDownUp } from "lucide-react";
import { todayISO } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { EmployeeSelect } from "@/features/employees/components/employee-select";
import { useToast } from "@/shared/providers/toast-provider";
import { SlotPreview } from "@/features/schedules/components/slot-preview";
import type { EmployeeLite } from "@/features/schedules/types";

function SwapSide({ title, users, onUsers, date, onDate, disabled }: { title: string; users: EmployeeLite[]; onUsers: (value: EmployeeLite[]) => void; date: string; onDate: (value: string) => void; disabled: boolean }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-4">
      <p className="text-sm font-semibold text-slate-800">{title}</p>
      <EmployeeSelect label="Pegawai" required selected={users} onChange={onUsers} disabled={disabled} />
      <label className="block space-y-1.5 text-xs font-medium text-slate-600">Tanggal<RequiredMark />
        <input type="date" required value={date} onChange={(event) => onDate(event.target.value)} disabled={disabled} className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-brand-500" />
      </label>
      <SlotPreview userId={users[0]?.id ?? null} date={date} />
    </div>
  );
}

export function SwapModal({ open, prefill = null, onClose, onSaved }: { open: boolean; /** Mengisi Jadwal 1 dari tanggal yang diklik di kalender. */ prefill?: { user: EmployeeLite; date: string } | null; onClose: () => void; onSaved: () => void }) {
  const { toast } = useToast();
  const [usersA, setUsersA] = useState<EmployeeLite[]>([]);
  const [usersB, setUsersB] = useState<EmployeeLite[]>([]);
  const [dateA, setDateA] = useState(todayISO);
  const [dateB, setDateB] = useState(todayISO);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && prefill) {
      setUsersA([prefill.user]);
      setDateA(prefill.date);
      setDateB(prefill.date);
    }
  }

  function reset() {
    setUsersA([]);
    setUsersB([]);
    setDateA(todayISO());
    setDateB(todayISO());
    setNote("");
  }

  function close() {
    if (saving) return;
    reset();
    onClose();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!usersA[0] || !usersB[0]) {
      toast({ type: "error", title: "Pegawai belum lengkap", description: "Pilih pegawai untuk kedua jadwal yang akan ditukar." });
      return;
    }
    setSaving(true);
    try {
      await schedulesApi.swap({ userAId: usersA[0].id, dateA, userBId: usersB[0].id, dateB, note: note.trim() || null });
      toast({ type: "success", title: "Jadwal berhasil ditukar" });
      reset();
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menukar jadwal", description: toErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title="Tukar Jadwal" description="Isi kedua jadwal akan saling dipertukarkan. Pegawai tidak dapat mengajukan sendiri; pertukaran dilakukan oleh admin atau supervisor." width="max-w-3xl" closeDisabled={saving}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid items-start gap-3 md:grid-cols-[1fr_auto_1fr]">
          <SwapSide title="Jadwal 1" users={usersA} onUsers={setUsersA} date={dateA} onDate={setDateA} disabled={saving} />
          <div className="flex items-center justify-center self-center text-slate-500"><ArrowDownUp size={20} className="md:rotate-90" /></div>
          <SwapSide title="Jadwal 2" users={usersB} onUsers={setUsersB} date={dateB} onDate={setDateB} disabled={saving} />
        </div>
        <label className="block space-y-1.5 text-xs font-medium text-slate-600">Catatan <span className="font-normal text-slate-500">(opsional)</span>
          <input maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: Pegawai meminta tukar langsung ke admin" className="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-brand-500" />
        </label>
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" loading={saving}>Tukar Jadwal</Button>
        </div>
      </form>
    </Modal>
  );
}
