"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek, todayISO } from "@/shared/lib/dates";
import { BlankCell, CalendarGrid, CELL_MIN_HEIGHT, DayNumber } from "@/shared/components/calendar/calendar-grid";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { CalendarLegend, DayCell, isoWeekday, uniqueShifts } from "@/features/shift-templates/components/calendar-ui";
import { monthsBetween } from "@/features/shift-templates/components/template-schedule-editor";
import { scheduleSummary } from "@/features/shift-templates/utils/template-form";
import { unitShifts } from "@/features/shift-templates/utils/template-validation";
import type { Issue, ScheduleUnit } from "@/features/shift-templates/utils/template-validation";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import { MODE_OPTIONS, PATTERN_OPTIONS, WEEKDAYS, contrastText, draftMinutes, formatRange, formatWorkMinutes, rangeSpan } from "@/features/shift-templates/types";
import type { ShiftDraft } from "@/features/shift-templates/types";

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
  info: { box: "border-brand-100 bg-brand-50 text-brand-800", Icon: Info },
} as const;

function Preview({ form, units, range }: { form: FormValues; units: ScheduleUnit[]; range: { start: string; end: string } }) {
  const months = useMemo(() => monthsBetween(range.start.slice(0, 7), range.end.slice(0, 7)), [range.start, range.end]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [tab, setTab] = useState<string>("all");
  const month = months.includes(selectedMonth) ? selectedMonth : months[0];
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

  const legendShifts = uniqueShifts(
    cells
      .filter((date) => date.startsWith(month) && date >= range.start && date <= range.end)
      .flatMap((date) => (active ? [active] : units).flatMap((unit) => unitShifts(form.pattern, unit, date) ?? [])),
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {grouped
          ? <div role="tablist" aria-label="Grup yang dipratinjau" className="flex flex-wrap gap-1">
            {[{ key: "all", label: "Semua grup" }, ...units].map((unit) => (
              <button key={unit.key} type="button" role="tab" aria-selected={tab === unit.key} onClick={() => setTab(unit.key)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${tab === unit.key ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{unit.label}</button>
            ))}
          </div>
          : <span />}
        <MonthNavigator month={month} today={todayISO()} onChange={setSelectedMonth} min={months[0]} max={months[months.length - 1]} />
      </div>

      {monthStats && (
        <p className="text-xs text-slate-600"><b className="text-slate-800">{monthStats.work}</b> hari kerja · <b className="text-slate-800">{monthStats.off}</b> libur · total jam kerja bulan ini <b className="text-slate-800">{formatWorkMinutes(monthStats.minutes)}</b></p>
      )}

      <CalendarGrid>
        {cells.map((date) => {
          if (!date.startsWith(month)) return <BlankCell key={date} />;
          const dayNumber = parseISODate(date).getDate();
          if (date < range.start || date > range.end) return <DayCell key={date} day={dayNumber} state="outside" />;
          if (active) {
            const shifts = unitShifts(form.pattern, active, date);
            return <DayCell key={date} day={dayNumber} state={shifts ? "work" : "off"} shifts={shifts?.map((shift) => ({ ...shift, note: `Kerja ${formatWorkMinutes(draftMinutes(shift))}` })) ?? []} />;
          }
          return (
            <div key={date} className={`${CELL_MIN_HEIGHT} flex flex-col gap-0.5 rounded-lg border border-slate-200 bg-white p-1.5`}>
              <DayNumber day={dayNumber} />
              {units.map((unit) => {
                const shifts = unitShifts(form.pattern, unit, date);
                return (
                  <span key={unit.key} className="flex items-center gap-1 truncate text-micro leading-tight text-slate-600" title={`${unit.label}: ${shifts ? shifts.map((shift) => shift.name).join(", ") : "Libur"}`}>
                    <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: shifts?.[0]?.color ?? "#CBD5E1" }} />
                    <span className="truncate"><b className="font-semibold">{unit.label}</b> {shifts ? shifts.map((shift) => shift.name.trim() || "Shift").join("/") : "Libur"}</span>
                  </span>
                );
              })}
            </div>
          );
        })}
      </CalendarGrid>
      <CalendarLegend shifts={legendShifts}>
        {!active && <span className="text-slate-500">Pilih tab grup untuk melihat detail jam tiap hari.</span>}
      </CalendarLegend>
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
                <div className="overflow-x-auto">
                  <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
                    {WEEKDAYS.map((weekday) => {
                      const shifts = weekdayShifts(form, unit, range, weekday.value);
                      return (
                        <div key={weekday.value} className="flex flex-col gap-1">
                          <span className={`text-center text-micro font-semibold uppercase tracking-wide ${weekday.value >= 6 ? "text-red-500" : "text-slate-500"}`}>{weekday.label}</span>
                          {shifts.length > 0
                            ? shifts.map((shift) => <span key={shift.key} title={`${shift.startTime}–${shift.endTime}`} className="flex min-h-10 items-center justify-center rounded-lg px-1.5 py-1 text-center text-micro font-bold leading-tight" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>{shift.name.trim() || "Shift"}</span>)
                            : <span className="flex min-h-10 items-center justify-center rounded-lg bg-slate-200 px-1.5 py-1 text-center text-micro font-bold text-slate-600 ring-1 ring-slate-300">Libur</span>}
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
