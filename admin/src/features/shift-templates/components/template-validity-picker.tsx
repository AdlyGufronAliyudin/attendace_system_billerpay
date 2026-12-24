"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarRange, ChevronDown } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { PRESET_DAYS, rangeOf, shiftDate } from "@/features/shift-templates/utils/template-form";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import { formatRange, monthLabel, rangeSpan } from "@/features/shift-templates/types";

const fieldClass = "h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export function ValidityPicker({ form, onChange, disabled }: { form: FormValues; onChange: (patch: Partial<FormValues>) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const range = rangeOf(form);
  const span = range ? rangeSpan(range.start, range.end) : null;
  const summary = !span
    ? "Pilih masa berlaku"
    : form.pattern === "MONTHLY"
      ? (form.startMonth === form.endMonth ? monthLabel(form.startMonth) : `${monthLabel(form.startMonth)} – ${monthLabel(form.endMonth)}`)
      : form.pattern === "YEARLY" ? `Tahun ${form.year}` : formatRange(range!.start, range!.end);

  return (
    <div ref={box} className="relative">
      <p className="mb-1.5 text-xs font-medium text-slate-600">Masa berlaku jadwal*</p>
      <button type="button" disabled={disabled} onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex h-10 w-full items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-left text-sm text-slate-800 outline-none hover:border-slate-300 focus-visible:border-blue-500 focus-visible:ring-2 focus-visible:ring-blue-100 disabled:opacity-60">
        <CalendarRange size={15} className="shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 truncate">{summary}</span>
        {span && <span className="shrink-0 text-[11px] text-slate-500">{span.days} hari</span>}
        <ChevronDown size={15} className={`shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-full min-w-72 max-w-md space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
          {form.pattern === "WEEKLY" && (<>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Dari tanggal
                <input type="date" value={form.startDate} onChange={(event) => onChange({ startDate: event.target.value, endDate: form.endDate < event.target.value ? event.target.value : form.endDate })} className={fieldClass} />
              </label>
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Sampai tanggal
                <input type="date" min={form.startDate} value={form.endDate} onChange={(event) => onChange({ endDate: event.target.value })} className={fieldClass} />
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_DAYS.map((preset) => <Button key={preset.days} type="button" size="sm" variant="secondary" disabled={!form.startDate} onClick={() => onChange({ endDate: shiftDate(form.startDate, preset.days - 1) })}>{preset.label}</Button>)}
            </div>
          </>)}
          {form.pattern === "MONTHLY" && (
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Dari bulan
                <input type="month" value={form.startMonth} onChange={(event) => onChange({ startMonth: event.target.value, endMonth: form.endMonth < event.target.value ? event.target.value : form.endMonth })} className={fieldClass} />
              </label>
              <label className="space-y-1 text-[11px] font-medium text-slate-500">Sampai bulan
                <input type="month" min={form.startMonth} value={form.endMonth} onChange={(event) => onChange({ endMonth: event.target.value })} className={fieldClass} />
              </label>
            </div>
          )}
          {form.pattern === "YEARLY" && (
            <label className="block space-y-1 text-[11px] font-medium text-slate-500">Tahun
              <input type="number" min={2000} max={2100} step={1} value={form.year} onChange={(event) => onChange({ year: event.target.value })} className={fieldClass} />
            </label>
          )}
          <div className="flex justify-end"><Button type="button" size="sm" onClick={() => setOpen(false)}>Selesai</Button></div>
        </div>
      )}
    </div>
  );
}
