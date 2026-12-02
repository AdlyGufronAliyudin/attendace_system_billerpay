"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { EmployeeSelect } from "@/components/employees/employee-select";
import { useToast } from "@/providers/toast-provider";
import type { EmployeeLite, ShiftBrief } from "@/components/schedules/types";
import { ShiftInlineEditor } from "./shift-inline-editor";
import { draftError, draftToInput, newShiftDraft, shiftToDraft } from "./types";
import type { AssignmentRow, ShiftDraft } from "./types";

const MAX_DAYS = 62;

export type AssignmentPrefill = {
  user: EmployeeLite;
  date: string;
  isDayOff: boolean;
  note: string | null;
  shifts: ShiftBrief[];
};

function dayCount(start: string, end: string) {
  if (!start || !end) return 0;
  return Math.round((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${start}T00:00:00Z`).getTime()) / 86_400_000) + 1;
}

export function AssignmentFormModal({
  open,
  editing,
  prefill = null,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: AssignmentRow | null;
  prefill?: AssignmentPrefill | null;
  shifts?: unknown;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [employee, setEmployee] = useState<EmployeeLite[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [isDayOff, setIsDayOff] = useState(false);
  const [drafts, setDrafts] = useState<ShiftDraft[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevEditing, setPrevEditing] = useState(editing);
  const [prevPrefill, setPrevPrefill] = useState(prefill);

  if (open !== prevOpen || editing !== prevEditing || prefill !== prevPrefill) {
    setPrevOpen(open);
    setPrevEditing(editing);
    setPrevPrefill(prefill);
    if (open) {
      if (prefill) {
        setEmployee([prefill.user]);
        setStartDate(prefill.date);
        setEndDate(prefill.date);
        setIsDayOff(prefill.isDayOff);
        setDrafts(prefill.isDayOff || prefill.shifts.length === 0 ? [newShiftDraft()] : [shiftToDraft(prefill.shifts[0])]);
        setNote(prefill.note ?? "");
      } else if (editing) {
        setEmployee([{ id: editing.user.id, employeeCode: editing.user.employeeCode, nama: editing.user.nama, jabatan: editing.user.jabatan }]);
        setStartDate(editing.date);
        setEndDate(editing.date);
        setIsDayOff(editing.isDayOff);
        setDrafts(editing.isDayOff || editing.shifts.length === 0 ? [newShiftDraft()] : [shiftToDraft(editing.shifts[0])]);
        setNote(editing.note ?? "");
      } else {
        const today = todayISO();
        setEmployee([]);
        setStartDate(today);
        setEndDate(today);
        setIsDayOff(false);
        setDrafts([newShiftDraft()]);
        setNote("");
      }
    }
  }

  const total = dayCount(startDate, endDate);
  const rangeInvalid = startDate !== "" && endDate !== "" && endDate < startDate;
  const rangeTooLong = total > MAX_DAYS;
  const locked = Boolean(editing || prefill);
  const original = editing ?? prefill;
  const extraShifts = original && !original.isDayOff ? Math.max(original.shifts.length - 1, 0) : 0;
  const inputClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (employee.length === 0) {
      toast({ type: "error", title: "Pegawai belum dipilih", description: "Pilih pegawai yang akan ditugaskan." });
      return;
    }
    const shiftError = isDayOff ? null : draftError(drafts[0] ?? newShiftDraft());
    if (shiftError) {
      toast({ type: "error", title: "Shift belum lengkap", description: shiftError });
      return;
    }
    if (rangeInvalid || rangeTooLong) return;
    setSaving(true);
    try {
      const response = await apiFetch("/schedules/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: [employee[0].id], startDate, endDate, isDayOff, shifts: isDayOff || !drafts[0] ? [] : [draftToInput(drafts[0])], note: note.trim() || null }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: prefill ? "Shift diperbarui" : editing ? "Penugasan diperbarui" : "Penugasan tersimpan", description: `${employee[0].nama} · ${total} hari` });
      onSaved();
    } catch (error) {
      toast({ type: "error", title: "Gagal menyimpan penugasan", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal open={open} onClose={() => !saving && onClose()} title={prefill ? "Edit Shift" : editing ? "Edit Penugasan" : "Tambah Penugasan"} description={original ? `${original.user.nama} · ${formatDateID(original.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}` : "Tetapkan jadwal manual untuk satu pegawai. Penugasan menimpa template jabatan pada tanggal tersebut."} width="max-w-xl" closeDisabled={saving}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {original ? (
            <div className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm"><p className="font-medium text-slate-800">{original.user.nama}</p><p className="text-xs text-slate-500">{original.user.employeeCode}{original.user.jabatan ? ` · ${original.user.jabatan.name}` : ""}</p></div>
          ) : (
            <EmployeeSelect label="Pegawai*" selected={employee} onChange={setEmployee} disabled={saving} />
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs font-medium text-slate-600">Tanggal mulai*
              <input required type="date" value={startDate} disabled={locked || saving} onChange={(event) => { setStartDate(event.target.value); if (endDate < event.target.value) setEndDate(event.target.value); }} className={inputClass} />
            </label>
            <label className="space-y-1.5 text-xs font-medium text-slate-600">Tanggal selesai*
              <input required type="date" min={startDate} value={endDate} disabled={saving} onChange={(event) => setEndDate(event.target.value)} className={inputClass} />
            </label>
          </div>
          {rangeInvalid && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">Tanggal selesai tidak boleh lebih awal dari tanggal mulai.</div>}
          {rangeTooLong && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-700">Rentang maksimal {MAX_DAYS} hari ({total} hari dipilih).</div>}
          {!rangeInvalid && !rangeTooLong && total > 1 && <p className="text-xs text-slate-500">Jadwal yang sama berlaku untuk {total} hari berturut-turut.</p>}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-medium text-slate-600">Jadwal*</p>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600">
                <input type="checkbox" checked={isDayOff} disabled={saving} onChange={(event) => { setIsDayOff(event.target.checked); }} className="h-3.5 w-3.5 accent-blue-600" />Libur
              </label>
            </div>
            {isDayOff ? (
              <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1.5 text-xs text-slate-500">Hari libur</span>
            ) : (
              <ShiftInlineEditor value={drafts} onChange={setDrafts} disabled={saving} />
            )}
            {extraShifts > 0 && <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">Jadwal sebelumnya memiliki {extraShifts + 1} shift. Satu hari hanya menyimpan satu shift; hanya shift pertama yang ditampilkan di sini.</p>}
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-slate-600">Catatan <span className="font-normal text-slate-400">(opsional)</span>
            <textarea maxLength={500} rows={2} value={note} disabled={saving} onChange={(event) => setNote(event.target.value)} className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" loading={saving} disabled={rangeInvalid || rangeTooLong}>{locked ? "Simpan Perubahan" : "Simpan Penugasan"}</Button>
          </div>
        </form>
      </Modal>

    </>
  );
}
