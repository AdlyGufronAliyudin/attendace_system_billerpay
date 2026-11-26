"use client";

import { MoonStar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SHIFT_COLORS, draftError, draftMinutes, formatWorkMinutes, newShiftDraft } from "./types";
import type { ShiftDraft } from "./types";

const fieldClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60";

export function ShiftInlineEditor({
  value,
  onChange,
  disabled,
  onDone,
}: {
  value: ShiftDraft[];
  onChange: (next: ShiftDraft[]) => void;
  disabled?: boolean;
  onDone?: () => void;
}) {
  function patch(key: string, change: Partial<ShiftDraft>) {
    onChange(value.map((draft) => (draft.key === key ? { ...draft, ...change } : draft)));
  }

  const presets = [
    { label: "Pagi", name: "Shift Pagi", startTime: "07:00", endTime: "15:00", color: "#F59E0B" },
    { label: "Siang", name: "Shift Siang", startTime: "12:00", endTime: "20:00", color: "#0EA5E9" },
    { label: "Sore", name: "Shift Sore", startTime: "15:00", endTime: "23:00", color: "#8B5CF6" },
    { label: "Malam", name: "Shift Malam", startTime: "22:00", endTime: "06:00", color: "#334155" },
  ];

  return (
    <div className="min-w-0 flex-1 space-y-2">
      {value.slice(0, 1).map((draft) => {
        const error = draft.name.trim() === "" && draft.startTime !== draft.endTime ? null : draftError(draft);
        const overnight = draft.startTime !== "" && draft.endTime !== "" && draft.endTime < draft.startTime;
        return (
          <div key={draft.key} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Nama shift*
              <input value={draft.name} maxLength={80} disabled={disabled} onChange={(event) => patch(draft.key, { name: event.target.value })} placeholder="Contoh: Shift Pagi" className={fieldClass} />
            </label>
            <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Jam mulai*
                <input type="time" step={60} value={draft.startTime} disabled={disabled} onChange={(event) => patch(draft.key, { startTime: event.target.value })} className={fieldClass} />
              </label>
              <span aria-hidden="true" className="pb-2 text-slate-400">→</span>
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Jam selesai*
                <input type="time" step={60} value={draft.endTime} disabled={disabled} onChange={(event) => patch(draft.key, { endTime: event.target.value })} className={fieldClass} />
              </label>
            </div>
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Toleransi terlambat (menit)
              <input type="number" min={0} max={240} step={1} value={draft.lateToleranceMinutes} disabled={disabled} onChange={(event) => patch(draft.key, { lateToleranceMinutes: event.target.value })} className={`${fieldClass} sm:max-w-40`} />
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-medium text-slate-500">Kode warna</span>
              {SHIFT_COLORS.map((color) => (
                <button key={color} type="button" disabled={disabled} onClick={() => patch(draft.key, { color })} aria-label={`Warna ${color}`} aria-pressed={draft.color.toUpperCase() === color} className={`size-5 rounded-full border-2 transition-transform ${draft.color.toUpperCase() === color ? "scale-110 border-slate-800" : "border-white ring-1 ring-slate-200"}`} style={{ backgroundColor: color }} />
              ))}
              <input type="color" value={draft.color} disabled={disabled} onChange={(event) => patch(draft.key, { color: event.target.value.toUpperCase() })} aria-label="Pilih warna lain" className="size-5 cursor-pointer rounded-full border border-slate-200 bg-white p-0" />
              {!error && draftMinutes(draft) > 0 && <span className="ml-2 text-[11px] font-medium text-slate-600">Total jam kerja: {formatWorkMinutes(draftMinutes(draft))}</span>}
              {overnight && !error && <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-blue-700"><MoonStar size={12} />Lintas tengah malam</span>}
            </div>
            {error && <p className="text-[11px] text-red-600">{error}</p>}
          </div>
        );
      })}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-slate-500">Quick akses:</span>
        {presets.map((preset) => {
          const current = value[0];
          const active = Boolean(current) && current.startTime === preset.startTime && current.endTime === preset.endTime && current.name === preset.name;
          return (
            <Button key={preset.label} type="button" size="sm" variant={active ? "primary" : "secondary"} disabled={disabled} aria-pressed={active} onClick={() => {
              const base = current ?? newShiftDraft();
              onChange([{ ...base, name: preset.name, startTime: preset.startTime, endTime: preset.endTime, color: preset.color }]);
            }}>{preset.label} <span className="font-normal opacity-80">{preset.startTime}–{preset.endTime}</span></Button>
          );
        })}
      </div>
      {onDone && <div className="flex justify-end"><Button type="button" size="sm" onClick={onDone}>Selesai</Button></div>}
    </div>
  );
}
