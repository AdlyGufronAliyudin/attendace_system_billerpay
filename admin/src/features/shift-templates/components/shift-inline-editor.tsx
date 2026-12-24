"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";
import { MoonStar } from "lucide-react";
import {
  SHIFT_COLORS,
  draftError,
  draftMinutes,
  formatWorkMinutes,
  newShiftDraft,
} from "@/features/shift-templates/types";
import type { ShiftDraft } from "@/features/shift-templates/types";

const fieldClass =
  "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-normal text-slate-800 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:opacity-60";

const PRESETS = [
  {
    label: "Pagi",
    name: "Shift Pagi",
    startTime: "07:00",
    endTime: "15:00",
    color: "#F59E0B",
  },
  {
    label: "Siang",
    name: "Shift Siang",
    startTime: "12:00",
    endTime: "20:00",
    color: "#0EA5E9",
  },
  {
    label: "Sore",
    name: "Shift Sore",
    startTime: "15:00",
    endTime: "23:00",
    color: "#8B5CF6",
  },
  {
    label: "Malam",
    name: "Shift Malam",
    startTime: "22:00",
    endTime: "06:00",
    color: "#334155",
  },
];

export function ShiftInlineEditor({
  value,
  onChange,
  disabled,
}: {
  value: ShiftDraft[];
  onChange: (next: ShiftDraft[]) => void;
  disabled?: boolean;
}) {
  function patch(key: string, change: Partial<ShiftDraft>) {
    onChange(
      value.map((draft) =>
        draft.key === key ? { ...draft, ...change } : draft,
      ),
    );
  }

  const current = value[0];
  const activePreset = current
    ? PRESETS.find(
        (preset) =>
          current.startTime === preset.startTime &&
          current.endTime === preset.endTime &&
          current.name === preset.name,
      )
    : undefined;

  function applyPreset(label: string) {
    const preset = PRESETS.find((item) => item.label === label);
    if (!preset) return;
    const base = current ?? newShiftDraft();
    onChange([
      {
        ...base,
        name: preset.name,
        startTime: preset.startTime,
        endTime: preset.endTime,
        color: preset.color,
      },
    ]);
  }

  return (
    <div className="min-w-0 flex-1 space-y-2">
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-600">Pilih cepat</p>
        <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap">
          {PRESETS.map((preset) => {
            const active = activePreset?.label === preset.label;
            return (
              <button
                key={preset.label}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => applyPreset(preset.label)}
                className={`inline-flex !h-6 !min-h-6 min-w-[1px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 !py-0 !text-[11px] leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 ${
                  active
                    ? "border-brand-600 bg-brand-50 font-semibold text-brand-700"
                    : "border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: preset.color }}
                  aria-hidden="true"
                />
                <span className="!text-[11px]">{preset.label}</span>
        
              </button>
            );
          })}
        </div>
      </div>

      {value.slice(0, 1).map((draft) => {
        const error =
          draft.name.trim() === "" && draft.startTime !== draft.endTime
            ? null
            : draftError(draft);
        const overnight =
          draft.startTime !== "" &&
          draft.endTime !== "" &&
          draft.endTime < draft.startTime;
        const minutes = draftMinutes(draft);

        return (
          <div
            key={draft.key}
            className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5"
          >
            <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-12">
              <label className="space-y-1 text-xs font-medium text-slate-600 sm:col-span-4">
                Nama shift
                <RequiredMark />
                <input
                  value={draft.name}
                  maxLength={80}
                  disabled={disabled}
                  onChange={(event) =>
                    patch(draft.key, { name: event.target.value })
                  }
                  placeholder="Contoh: Shift Pagi"
                  className={fieldClass}
                />
              </label>

              <label className="space-y-1 text-xs font-medium text-slate-600 sm:col-span-3">
                Jam mulai
                <RequiredMark />
                <input
                  type="time"
                  step={60}
                  value={draft.startTime}
                  disabled={disabled}
                  onChange={(event) =>
                    patch(draft.key, { startTime: event.target.value })
                  }
                  className={fieldClass}
                />
              </label>

              <div className="flex items-end gap-2 sm:col-span-3">
                <span
                  aria-hidden="true"
                  className="hidden pb-2 text-slate-500 sm:inline"
                >
                  →
                </span>
                <label className="w-full space-y-1 text-xs font-medium text-slate-600">
                  Jam selesai
                  <RequiredMark />
                  <input
                    type="time"
                    step={60}
                    value={draft.endTime}
                    disabled={disabled}
                    onChange={(event) =>
                      patch(draft.key, { endTime: event.target.value })
                    }
                    className={fieldClass}
                  />
                </label>
              </div>

              <label className="space-y-1 text-xs font-medium text-slate-600 sm:col-span-2">
                <span className="block truncate" title="Toleransi (menit)">
                  Toleransi (mnt)
                </span>
                <input
                  type="number"
                  min={0}
                  max={240}
                  step={1}
                  value={draft.lateToleranceMinutes}
                  disabled={disabled}
                  onChange={(event) =>
                    patch(draft.key, {
                      lateToleranceMinutes: event.target.value,
                    })
                  }
                  className={fieldClass}
                />
              </label>
            </div>

            {/* Kode Warna */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs font-medium text-slate-600">
                Kode warna
              </span>
              {SHIFT_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  disabled={disabled}
                  onClick={() => patch(draft.key, { color })}
                  aria-label={`Warna ${color}`}
                  aria-pressed={draft.color.toUpperCase() === color}
                  className={`size-5 rounded-full border-2 transition-transform ${
                    draft.color.toUpperCase() === color
                      ? "scale-110 border-slate-800"
                      : "border-white ring-1 ring-slate-200"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                value={draft.color}
                disabled={disabled}
                onChange={(event) =>
                  patch(draft.key, { color: event.target.value.toUpperCase() })
                }
                aria-label="Pilih warna lain"
                className="size-5 cursor-pointer rounded-full border border-slate-200 bg-white p-0"
              />
            </div>

            {!error && (minutes > 0 || overnight) && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {minutes > 0 && (
                  <span className="text-micro font-medium text-slate-600">
                    Total jam kerja: {formatWorkMinutes(minutes)}
                  </span>
                )}
                {overnight && (
                  <span className="inline-flex items-center gap-1 text-micro text-brand-700">
                    <MoonStar size={12} />
                    Lintas tengah malam
                  </span>
                )}
              </div>
            )}
            {error && <p className="text-micro text-red-600">{error}</p>}
          </div>
        );
      })}
    </div>
  );
}
