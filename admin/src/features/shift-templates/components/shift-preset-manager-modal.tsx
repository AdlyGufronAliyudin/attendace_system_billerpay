"use client";

import { useState } from "react";
import { MoonStar, Pencil, Plus, Trash2 } from "lucide-react";
import { toErrorMessage } from "@/shared/api/api-client";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { TextField } from "@/shared/components/ui/text-field";
import { useToast } from "@/shared/providers/toast-provider";
import { shiftPresetsApi } from "@/features/shift-templates/api/shift-presets-api";
import type { ShiftPreset, ShiftPresetInput } from "@/features/shift-templates/api/shift-presets-api";
import { reloadShiftPresets, useShiftPresets } from "@/features/shift-templates/hooks/use-shift-presets";
import { SHIFT_COLORS } from "@/features/shift-templates/types";

type FormState = { id?: number; values: ShiftPresetInput } | null;

const emptyValues: ShiftPresetInput = { name: "", startTime: "08:00", endTime: "17:00", color: SHIFT_COLORS[0], lateToleranceMinutes: 0 };

export function ShiftPresetManagerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { toast } = useToast();
  const { presets, loading, error } = useShiftPresets();
  const [form, setForm] = useState<FormState>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const patch = (change: Partial<ShiftPresetInput>) => setForm((current) => current && { ...current, values: { ...current.values, ...change } });

  function close() {
    if (busy) return;
    setForm(null);
    setDeleteId(null);
    onClose();
  }

  async function run(request: () => Promise<unknown>, success: string, failure: string) {
    setBusy(true);
    try {
      await request();
      toast({ type: "success", title: success });
      setForm(null);
      setDeleteId(null);
      await reloadShiftPresets();
    } catch (cause) {
      toast({ type: "error", title: failure, description: toErrorMessage(cause) });
    } finally {
      setBusy(false);
    }
  }

  function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!form) return;
    void run(() => shiftPresetsApi.save(form.id, form.values), form.id ? "Preset diperbarui" : "Preset ditambahkan", "Gagal menyimpan preset");
  }

  function edit(preset: ShiftPreset) {
    const { id, ...values } = preset;
    setDeleteId(null);
    setForm({ id, values });
  }

  return (
    <Modal open={open} onClose={close} title="Kelola Pilih Cepat" description="Tambah, ubah, atau hapus preset shift. Jadwal yang sudah tersimpan tidak ikut berubah." width="max-w-xl" closeDisabled={busy}>
      <div className="space-y-4">
        {!form && (
          <div className="flex justify-end">
            <Button type="button" onClick={() => setForm({ values: emptyValues })} disabled={busy}><Plus size={15} />Tambah preset</Button>
          </div>
        )}

        {form && (
          <form onSubmit={handleSave} className="space-y-3 rounded-xl border border-brand-100 bg-brand-50/40 p-4">
            <p className="text-sm font-semibold text-slate-800">{form.id ? "Edit preset" : "Preset baru"}</p>
            <TextField label="Nama shift" required autoFocus minLength={2} maxLength={80} value={form.values.name} onChange={(event) => patch({ name: event.target.value })} placeholder="Contoh: Shift Middle" />
            <div className="grid gap-3 sm:grid-cols-3">
              <TextField label="Jam mulai" required type="time" value={form.values.startTime} onChange={(event) => patch({ startTime: event.target.value })} />
              <TextField label="Jam selesai" required type="time" value={form.values.endTime} onChange={(event) => patch({ endTime: event.target.value })} />
              <TextField label="Toleransi (mnt)" type="number" min={0} max={240} value={String(form.values.lateToleranceMinutes)} onChange={(event) => patch({ lateToleranceMinutes: Number(event.target.value) })} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-slate-600">Kode warna</span>
              {SHIFT_COLORS.map((color) => (
                <button key={color} type="button" onClick={() => patch({ color })} aria-label={`Warna ${color}`} aria-pressed={form.values.color === color} className={`size-5 rounded-full border-2 ${form.values.color === color ? "scale-110 border-slate-800" : "border-white ring-1 ring-slate-200"}`} style={{ backgroundColor: color }} />
              ))}
              <input type="color" value={form.values.color} onChange={(event) => patch({ color: event.target.value.toUpperCase() })} aria-label="Pilih warna lain" className="size-5 cursor-pointer rounded-full border border-slate-200 bg-white p-0" />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setForm(null)} disabled={busy}>Batal</Button>
              <Button type="submit" size="sm" loading={busy}>Simpan</Button>
            </div>
          </form>
        )}

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}

        <div className="max-h-[40dvh] overflow-y-auto rounded-xl border border-slate-200">
          {presets.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">{loading ? "Memuat preset..." : "Belum ada preset."}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {presets.map((preset) => (
                <li key={preset.id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                  <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: preset.color }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-800">{preset.name}</p>
                    <p className="text-xs tabular-nums text-slate-500">
                      {preset.startTime} – {preset.endTime}
                      {preset.endTime < preset.startTime && <MoonStar size={11} className="ml-1 inline text-brand-600" aria-label="Lintas tengah malam" />}
                      {preset.lateToleranceMinutes > 0 && ` · toleransi ${preset.lateToleranceMinutes} mnt`}
                    </p>
                  </div>
                  {deleteId === preset.id ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-red-700">Hapus preset ini?</span>
                      <Button type="button" size="sm" variant="secondary" onClick={() => setDeleteId(null)} disabled={busy}>Batal</Button>
                      <Button type="button" size="sm" variant="danger" loading={busy} onClick={() => void run(() => shiftPresetsApi.remove(preset.id), "Preset dihapus", "Gagal menghapus preset")}>Hapus</Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button type="button" disabled={busy} onClick={() => edit(preset)} aria-label={`Edit ${preset.name}`} className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><Pencil size={15} /></button>
                      <button type="button" disabled={busy} onClick={() => setDeleteId(preset.id)} aria-label={`Hapus ${preset.name}`} className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-40"><Trash2 size={15} /></button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-end border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={close} disabled={busy}>Tutup</Button>
        </div>
      </div>
    </Modal>
  );
}
