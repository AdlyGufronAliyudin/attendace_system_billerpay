"use client";

import { useState } from "react";
import { Settings2 } from "lucide-react";
import { HorizontalScroller } from "@/shared/components/ui/horizontal-scroller";
import { ShiftPresetManagerModal } from "@/features/shift-templates/components/shift-preset-manager-modal";
import { useShiftPresets } from "@/features/shift-templates/hooks/use-shift-presets";
import type { ShiftPreset } from "@/features/shift-templates/api/shift-presets-api";
import type { ShiftDraft } from "@/features/shift-templates/types";

/** "Pilih cepat": < preset ... > lalu tombol kelola. */
export function ShiftPresetBar({ current, onPick, disabled }: { current: ShiftDraft | undefined; onPick: (preset: ShiftPreset) => void; disabled?: boolean }) {
  const { presets, loading, error } = useShiftPresets();
  const [managing, setManaging] = useState(false);

  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-slate-600">Pilih cepat</p>
      <HorizontalScroller
        label="preset shift"
        trailing={
          <button type="button" disabled={disabled} onClick={() => setManaging(true)} aria-label="Kelola pilih cepat" title="Kelola pilih cepat" className="flex size-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40">
            <Settings2 size={13} />
          </button>
        }
      >
        {presets.length === 0 && <span className="text-xs text-slate-500">{loading ? "Memuat preset..." : error || "Belum ada preset."}</span>}
        {presets.map((preset) => {
          const active = current?.startTime === preset.startTime && current.endTime === preset.endTime && current.name === preset.name;
          return (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              title={`${preset.name} ${preset.startTime}–${preset.endTime}`}
              onClick={() => onPick(preset)}
              className={`inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 !text-[11px] leading-none transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 ${
                active ? "border-brand-600 bg-brand-50 font-semibold text-brand-700" : "border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: preset.color }} aria-hidden="true" />
              {preset.name.replace(/^shift\s+/i, "")}
            </button>
          );
        })}
      </HorizontalScroller>
      <ShiftPresetManagerModal open={managing} onClose={() => setManaging(false)} />
    </div>
  );
}
