"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info, XCircle } from "lucide-react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { monthsBetween } from "./template-schedule-editor";
import { scheduleSummary } from "./template-form";
import { unitShifts } from "./template-validation";
import type { Issue, ScheduleUnit } from "./template-validation";
import type { FormValues } from "../shift-schedule/template-form";
import { MODE_OPTIONS, PATTERN_OPTIONS, WEEKDAYS, contrastText, draftMinutes, formatRange, formatWorkMinutes, monthLabel, rangeSpan } from "./types";
import type { ShiftDraft } from "./types";

function isoWeekday(date: string) {
  return ((parseISODate(date).getDay() + 6) % 7) + 1;
}

function weekdayShifts(form: FormValues, unit: ScheduleUnit, range: { start: string; end: string }, weekday: number): ShiftDraft[] {
  if (form.pattern === "WEEKLY") {
    const day = unit.days.find((item) => item.weekday === weekday);
    return day?.work ? day.shifts : [];
  }
  const unique = new Map<string, ShiftDraft>();
  Object.entries(unit.dates)
    .filter(([date]) => date >= range.start && date <= range.end && isoWeekday(date) === weekday)
    .forEach(([, list]) => list.forEach((draft) => unique.set(`${draft.name.trim()}|${draft.startTime}|${draft.endTime}`, draft)));
  return [...unique.values()];
}

function workDayLabel(form: FormValues, unit: ScheduleUnit, range: { start: string; end: string }) {
  if (form.pattern === "WEEKLY") return `${unit.days.filter((day) => day.work).length} hari/minggu`;
  return `${Object.keys(unit.dates).filter((date) => date >= range.start && date <= range.end).length} tanggal`;
}

const issueStyle = {
  error: { box: "border-red-200 bg-red-50 text-red-800", Icon: XCircle },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-800", Icon: AlertTriangle },
  info: { box: "border-blue-100 bg-blue-50 text-blue-800", Icon: Info },
} as const;

function Preview({ form, units, range }: { form: FormValues; units: ScheduleUnit[]; range: { start: string; end: string } }) {
  const months = useMemo(() => monthsBetween(range.start.slice(0, 7), range.end.slice(0, 7)), [range.start, range.end]);
  const [monthIndex, setMonthIndex] = useState(0);
  const [tab, setTab] = useState<string>("all");
  const month = months[Math.min(monthIndex, months.length - 1)];
  const grouped = units.length > 1;
  const active = grouped && tab !== "all" ? units.find((unit) => unit.key === tab) ?? null : grouped ? null : units[0];

  const cells = useMemo(() => {
    if (!month) return [];
    const anchor = parseISODate(`${month}-01`);
    return eachISODate(startOfWeek(startOfMonth(anchor)), addDays(startOfWeek(endOfMonth(anchor)), 6));
  }, [month]);

  if (!month) return null;
  const monthStats = (() => {
    if (!active) return null;
    let work = 0;
    let off = 0;
    let minutes = 0;
    cells.filter((date) => date.startsWith(month) && date >= range.start && date <= range.end).forEach((date) => {
      const shifts = unitShifts(form.pattern, active, date);
      if (shifts) {
        work += 1;
        minutes += shifts.reduce((total, shift) => total + draftMinutes(shift), 0);
      } else off += 1;
    });
    return { work, off, minutes };
  })();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {grouped
          ? <div role="tablist" aria-label="Grup yang dipratinjau" className="flex flex-wrap gap-1">
            {[{ key: "all", label: "Semua grup" }, ...units].map((unit) => (
              <button key={unit.key} type="button" role="tab" aria-selected={tab === unit.key} onClick={() => setTab(unit.key)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${tab === unit.key ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{unit.label}</button>
            ))}
          </div>
          : <span />}
        <div className="flex items-center gap-1.5">
          <Button type="button" size="sm" variant="secondary" onClick={() => setMonthIndex(Math.max(0, monthIndex - 1))} disabled={monthIndex <= 0} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
          <span className="min-w-32 text-center text-sm font-semibold capitalize text-slate-700">{monthLabel(month)}</span>
          <Button type="button" size="sm" variant="secondary" onClick={() => setMonthIndex(Math.min(months.length - 1, monthIndex + 1))} disabled={monthIndex >= months.length - 1} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
        </div>
      </div>

      {monthStats && (
        <p className="text-xs text-slate-600"><b className="text-slate-800">{monthStats.work}</b> hari kerja · <b className="text-slate-800">{monthStats.off}</b> libur · total jam kerja bulan ini <b className="text-slate-800">{formatWorkMinutes(monthStats.minutes)}</b></p>
      )}

      <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-2 [scrollbar-width:thin]">
        <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
          {WEEKDAYS.map((weekday) => <div key={weekday.value} className={`py-1 text-center text-[11px] font-semibold uppercase tracking-wide ${weekday.value >= 6 ? "text-red-500" : "text-slate-500"}`}>{weekday.short}</div>)}
          {cells.map((date) => {
            const dayNumber = parseISODate(date).getDate();
            if (!date.startsWith(month) || date < range.start || date > range.end) {
              return <div key={date} className="min-h-[84px] rounded-lg border border-dashed border-slate-200 p-1.5 text-[11px] text-slate-300">{date.startsWith(month) ? dayNumber : ""}</div>;
            }
            if (active) {
              const shifts = unitShifts(form.pattern, active, date);
              const label = shifts ? shifts.map((shift) => shift.name.trim() || "Shift").join(" / ") : "Libur";
              return (
                <div key={date} className={`relative flex min-h-[84px] flex-col overflow-hidden rounded-lg border ${shifts ? "border-transparent" : "border-slate-300 bg-slate-200"}`}>
                  {shifts && <span className="absolute inset-0 flex flex-col" aria-hidden="true">{shifts.map((shift) => <span key={shift.key} className="flex-1" style={{ backgroundColor: shift.color }} />)}</span>}
                  <span className="relative flex px-1.5 pt-1.5"><span className="block max-w-full truncate rounded-md bg-white/85 px-1.5 py-0.5 text-[11px] font-bold text-slate-700" title={`(${dayNumber}) ${label}`}>({dayNumber}) {label}</span></span>
                  {shifts && (
                    <span className="relative mt-auto flex flex-col gap-0.5 px-1.5 pb-1.5">
                      {shifts.map((shift) => <span key={shift.key} className="block leading-tight" style={{ color: contrastText(shift.color) }}><span className="block truncate text-[10px] font-semibold tabular-nums">{shift.startTime}–{shift.endTime}</span><span className="block truncate text-[10px] opacity-90">Kerja {formatWorkMinutes(draftMinutes(shift))}</span></span>)}
                    </span>
                  )}
                </div>
              );
            }
            return (
              <div key={date} className="flex min-h-[84px] flex-col gap-0.5 rounded-lg border border-slate-200 bg-white p-1">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">{dayNumber}</span>
                {units.map((unit) => {
                  const shifts = unitShifts(form.pattern, unit, date);
                  return (
                    <span key={unit.key} className="flex items-center gap-1 truncate text-[10px] leading-tight text-slate-600" title={`${unit.label}: ${shifts ? shifts.map((shift) => shift.name).join(", ") : "Libur"}`}>
                      <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: shifts?.[0]?.color ?? "#CBD5E1" }} />
                      <span className="truncate"><b className="font-semibold">{unit.label}</b> {shifts ? shifts.map((shift) => shift.name.trim() || "Shift").join("/") : "Libur"}</span>
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

export function ReviewStep({
  form,
  range,
  units,
  jabatanName,
  issues,
  checking,
  onGoToStep,
}: {
  form: FormValues;
  range: { start: string; end: string };
  units: ScheduleUnit[];
  jabatanName: string;
  issues: Issue[];
  checking: boolean;
  onGoToStep: (step: number) => void;
}) {
  const span = rangeSpan(range.start, range.end);
  const patternLabel = PATTERN_OPTIONS.find((option) => option.value === form.pattern)?.label ?? form.pattern;
  const modeLabel = MODE_OPTIONS.find((option) => option.value === form.mode)?.label ?? form.mode;
  const errors = issues.filter((issue) => issue.level === "error").length;
  const warnings = issues.filter((issue) => issue.level === "warning").length;

  const rows: [string, string][] = [
    ["Nama template", form.name.trim()],
    ["Jabatan", jabatanName || "-"],
    ["Tipe", modeLabel],
    ["Berlaku untuk", patternLabel],
    ["Periode", `${formatRange(range.start, range.end)}${span ? ` (${span.days} hari)` : ""}`],
  ];

  return (
    <div className="space-y-5">
      <section aria-labelledby="review-summary" className="space-y-2">
        <h3 id="review-summary" className="text-sm font-semibold text-slate-800">Ringkasan konfigurasi</h3>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm sm:grid-cols-2">
          {rows.map(([label, value]) => <div key={label} className="flex gap-2"><dt className="w-28 shrink-0 text-xs text-slate-500">{label}</dt><dd className="min-w-0 break-words font-medium text-slate-800">{value}</dd></div>)}
          {form.description.trim() && <div className="flex gap-2 sm:col-span-2"><dt className="w-28 shrink-0 text-xs text-slate-500">Deskripsi</dt><dd className="min-w-0 break-words text-slate-700">{form.description.trim()}</dd></div>}
        </dl>
        <div className="space-y-3">
          {units.map((unit, index) => {
            const summary = scheduleSummary(form.pattern, unit.days, unit.dates, range);
            const weekly = form.pattern === "WEEKLY";
            return (
              <div key={unit.key} className="space-y-2 rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {form.mode === "GROUP_ROTATION" ? unit.label : "Seluruh pegawai jabatan"}
                    {form.mode === "GROUP_ROTATION" && <span className="ml-2 text-xs font-normal text-slate-500">{form.groups[index]?.memberIds.length ?? 0} pegawai</span>}
                  </p>
                  <p className="text-xs text-slate-600">{workDayLabel(form, unit, range)} · total jam kerja <b className="text-slate-800">{formatWorkMinutes(summary.minutes)}{weekly ? " / minggu" : ""}</b></p>
                </div>
                <div className="overflow-x-auto [scrollbar-width:thin]">
                  <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((weekday) => {
                      const shifts = weekdayShifts(form, unit, range, weekday.value);
                      return (
                        <div key={weekday.value} className="flex flex-col gap-1">
                          <span className={`text-center text-[11px] font-semibold uppercase tracking-wide ${weekday.value >= 6 ? "text-red-500" : "text-slate-500"}`}>{weekday.label}</span>
                          {shifts.length > 0
                            ? shifts.map((shift) => <span key={shift.key} title={`${shift.startTime}–${shift.endTime}`} className="flex min-h-10 items-center justify-center rounded-lg px-1.5 py-1 text-center text-[11px] font-bold leading-tight" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>{shift.name.trim() || "Shift"}</span>)
                            : <span className="flex min-h-10 items-center justify-center rounded-lg bg-slate-200 px-1.5 py-1 text-center text-[11px] font-bold text-slate-600 ring-1 ring-slate-300">Libur</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="review-validation" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="review-validation" className="text-sm font-semibold text-slate-800">Validasi konflik</h3>
          <span className="text-xs text-slate-500">{checking ? "Memeriksa template lain..." : `${errors} galat · ${warnings} peringatan`}</span>
        </div>
        {issues.length === 0 && !checking
          ? <p className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"><CheckCircle2 size={16} className="shrink-0" />Tidak ada konflik. Template siap disimpan.</p>
          : <ul className="space-y-1.5">
            {issues.map((issue, index) => {
              const { box, Icon } = issueStyle[issue.level];
              return (
                <li key={`${index}-${issue.message}`} className={`flex items-start gap-2 rounded-lg border px-3 py-2.5 text-xs leading-5 ${box}`}>
                  <Icon size={16} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">{issue.message}</span>
                  {issue.step !== undefined && <button type="button" onClick={() => onGoToStep(issue.step!)} className="shrink-0 font-semibold underline underline-offset-2">Perbaiki</button>}
                </li>
              );
            })}
          </ul>}
        {errors > 0 && <p className="text-xs text-red-700">Perbaiki seluruh galat sebelum menyimpan. Peringatan tidak menghalangi penyimpanan.</p>}
      </section>

      <section aria-labelledby="review-preview" className="space-y-2">
        <h3 id="review-preview" className="text-sm font-semibold text-slate-800">Preview jadwal</h3>
        <Preview form={form} units={units} range={range} />
      </section>
    </div>
  );
}
