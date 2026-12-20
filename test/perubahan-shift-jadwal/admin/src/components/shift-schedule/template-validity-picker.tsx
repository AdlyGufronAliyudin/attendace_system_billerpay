"use client";

import { CalendarRange } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRESET_DAYS, periodLabel, rangeOf, shiftDate } from "./template-form";
import type { FormValues } from "./template-form";
import { rangeSpan } from "./types";

const fieldClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60";

/**
 * Input masa berlaku jadwal. Berada di langkah 1 (Info & masa berlaku)
 * dan tampil langsung (inline) karena bentuk input mengikuti "Tipe template":
 * rentang tanggal (mingguan), rentang bulan (bulanan), atau satu tahun (tahunan).
 */
export function ValidityPicker({ form, onChange, disabled }: { form: FormValues; onChange: (patch: Partial<FormValues>) => void; disabled?: boolean }) {
  const range = rangeOf(form);
  const span = range ? rangeSpan(range.start, range.end) : null;

  return (
    <div role="group" aria-labelledby="validity-label" className="space-y-3">
      <p id="validity-label" className="text-xs font-medium text-slate-600">Masa berlaku jadwal*</p>

      {form.pattern === "WEEKLY" && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-[11px] font-medium text-slate-500">Dari tanggal
              <input type="date" required value={form.startDate} disabled={disabled} onChange={(event) => onChange({ startDate: event.target.value, endDate: form.endDate < event.target.value ? event.target.value : form.endDate })} className={fieldClass} />
            </label>
            <label className="space-y-1 text-[11px] font-medium text-slate-500">Sampai tanggal
              <input type="date" required min={form.startDate} value={form.endDate} disabled={disabled} onChange={(event) => onChange({ endDate: event.target.value })} className={fieldClass} />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-medium text-slate-500">Durasi cepat dari tanggal awal:</span>
            {PRESET_DAYS.map((preset) => {
              const active = Boolean(form.startDate) && form.endDate === shiftDate(form.startDate, preset.days - 1);
              return (
                <Button key={preset.days} type="button" size="sm" variant={active ? "primary" : "secondary"} aria-pressed={active} disabled={disabled || !form.startDate} onClick={() => onChange({ endDate: shiftDate(form.startDate, preset.days - 1) })}>{preset.label}</Button>
              );
            })}
          </div>
        </div>
      )}

      {form.pattern === "MONTHLY" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-[11px] font-medium text-slate-500">Dari bulan
            <input type="month" required value={form.startMonth} disabled={disabled} onChange={(event) => onChange({ startMonth: event.target.value, endMonth: form.endMonth < event.target.value ? event.target.value : form.endMonth })} className={fieldClass} />
          </label>
          <label className="space-y-1 text-[11px] font-medium text-slate-500">Sampai bulan
            <input type="month" required min={form.startMonth} value={form.endMonth} disabled={disabled} onChange={(event) => onChange({ endMonth: event.target.value })} className={fieldClass} />
          </label>
        </div>
      )}

      {form.pattern === "YEARLY" && (
        <label className="block max-w-48 space-y-1 text-[11px] font-medium text-slate-500">Tahun
          <input type="number" required min={2000} max={2100} step={1} value={form.year} disabled={disabled} onChange={(event) => onChange({ year: event.target.value })} className={fieldClass} />
        </label>
      )}

      {span && (
        <p className="flex flex-wrap items-center gap-x-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <CalendarRange size={14} className="text-slate-400" aria-hidden="true" />
          Berlaku <b className="text-slate-800">{periodLabel(form)}</b>
          <span className="text-slate-400">·</span>
          <b className="text-slate-800">{span.days} hari</b>
        </p>
      )}
    </div>
  );
}
