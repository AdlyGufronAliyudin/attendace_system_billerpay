"use client";

import { addDays, endOfMonth, startOfMonth, toISODate } from "@/shared/lib/dates";

export type PeriodRange = { startDate: string; endDate: string };

type PresetKey = "today" | "week" | "month" | "lastMonth" | "year";

const presets: { key: PresetKey; label: string }[] = [
  { key: "today", label: "Hari ini" },
  { key: "week", label: "7 hari terakhir" },
  { key: "month", label: "Bulan ini" },
  { key: "lastMonth", label: "Bulan lalu" },
  { key: "year", label: "Tahun ini" },
];

export function presetRange(key: PresetKey): PeriodRange {
  const now = new Date();
  switch (key) {
    case "today":
      return { startDate: toISODate(now), endDate: toISODate(now) };
    case "week":
      return { startDate: toISODate(addDays(now, -6)), endDate: toISODate(now) };
    case "lastMonth": {
      const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return { startDate: toISODate(startOfMonth(previous)), endDate: toISODate(endOfMonth(previous)) };
    }
    case "year":
      return { startDate: `${now.getFullYear()}-01-01`, endDate: `${now.getFullYear()}-12-31` };
    default:
      return { startDate: toISODate(startOfMonth(now)), endDate: toISODate(endOfMonth(now)) };
  }
}

export function currentMonthRange() {
  return presetRange("month");
}

function activePreset(range: PeriodRange) {
  return presets.find((preset) => {
    const value = presetRange(preset.key);
    return value.startDate === range.startDate && value.endDate === range.endDate;
  })?.key ?? "custom";
}

const inputClass = "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100";

export function PeriodFilter({ value, onChange }: { value: PeriodRange; onChange: (value: PeriodRange) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Pilih periode"
        value={activePreset(value)}
        onChange={(event) => {
          if (event.target.value !== "custom") onChange(presetRange(event.target.value as PresetKey));
        }}
        className={inputClass}
      >
        {presets.map((preset) => <option key={preset.key} value={preset.key}>{preset.label}</option>)}
        <option value="custom">Kustom</option>
      </select>
      <input
        type="date"
        aria-label="Tanggal mulai"
        value={value.startDate}
        max={value.endDate}
        onChange={(event) => event.target.value && onChange({ startDate: event.target.value, endDate: value.endDate })}
        className={inputClass}
      />
      <span className="text-xs text-slate-500">s/d</span>
      <input
        type="date"
        aria-label="Tanggal selesai"
        value={value.endDate}
        min={value.startDate}
        onChange={(event) => event.target.value && onChange({ startDate: value.startDate, endDate: event.target.value })}
        className={inputClass}
      />
    </div>
  );
}
