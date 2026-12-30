"use client";

import { useMemo, useState } from "react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek, todayISO } from "@/shared/lib/dates";
import { BlankCell, CalendarGrid } from "@/shared/components/calendar/calendar-grid";
import { CALENDAR_THEME } from "@/shared/components/calendar/calendar-theme";
import { DayTile } from "@/shared/components/calendar/day-tile";
import { HorizontalScroller } from "@/shared/components/ui/horizontal-scroller";
import type { EmployeeLite } from "@/features/schedules/types";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { CalendarLegend, DayCell, uniqueShifts } from "@/features/shift-templates/components/calendar-ui";
import { monthsBetween } from "@/features/shift-templates/components/template-schedule-editor";
import { scheduleSummary } from "@/features/shift-templates/utils/template-form";
import { unitShifts } from "@/features/shift-templates/utils/template-units";
import type { ScheduleUnit } from "@/features/shift-templates/utils/template-units";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import { MODE_OPTIONS, PATTERN_OPTIONS, draftMinutes, formatRange, formatWorkMinutes, rangeSpan } from "@/features/shift-templates/types";

function workDayLabel(form: FormValues, unit: ScheduleUnit, range: { start: string; end: string }) {
  if (form.pattern === "WEEKLY") return `${unit.days.filter((day) => day.work).length} hari/minggu`;
  return `${Object.keys(unit.dates).filter((date) => date >= range.start && date <= range.end).length} tanggal`;
}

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
            return <DayCell key={date} day={dayNumber} state={shifts ? "work" : "off"} shifts={shifts ?? []} />;
          }
          const chips = units.map((unit) => {
            const shifts = unitShifts(form.pattern, unit, date);
            const name = shifts ? shifts.map((shift) => shift.name.trim() || "Shift").join(" / ") : "Libur";
            return { key: unit.key, label: unit.label, detail: name, color: shifts?.[0]?.color ?? CALENDAR_THEME.offColor };
          });
          return <DayTile key={date} day={dayNumber} chips={chips} heightClass="min-h-[92px]" title={chips.map((chip) => `${chip.label}: ${chip.detail}`).join("\n")} />;
        })}
      </CalendarGrid>
      <CalendarLegend shifts={legendShifts}>
        {!active && <span className="text-slate-500">Pilih tab grup untuk melihat detail jam tiap hari.</span>}
      </CalendarLegend>
    </div>
  );
}

function MemberStrip({ label, members }: { label: string; members: EmployeeLite[] | null }) {
  if (!members) return <p className="text-xs text-slate-500">Memuat nama pegawai...</p>;
  if (members.length === 0) return <p className="text-xs text-amber-700">Belum ada pegawai.</p>;
  return (
    <HorizontalScroller label={label}>
      {members.map((member) => (
        <span key={member.id} title={member.employeeCode} className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-white py-0.5 pl-0.5 pr-2.5 text-xs text-slate-700">
          <span aria-hidden="true" className="flex size-5 items-center justify-center rounded-full bg-brand-100 text-micro font-bold uppercase text-brand-700">{member.nama.slice(0, 1)}</span>
          {member.nama}
        </span>
      ))}
    </HorizontalScroller>
  );
}

export function ReviewStep({
  form,
  range,
  units,
  jabatanName,
  employees,
  employeesError,
}: {
  form: FormValues;
  range: { start: string; end: string };
  units: ScheduleUnit[];
  jabatanName: string;
  employees: EmployeeLite[] | null;
  employeesError: string;
}) {
  const span = rangeSpan(range.start, range.end);
  const patternLabel = PATTERN_OPTIONS.find((option) => option.value === form.pattern)?.label ?? form.pattern;
  const modeLabel = MODE_OPTIONS.find((option) => option.value === form.mode)?.label ?? form.mode;
  const grouped = form.mode === "GROUP_ROTATION";

  const rows: [string, string][] = [
    ["Nama template", form.name.trim()],
    ["Jabatan", jabatanName || "-"],
    ["Tipe", modeLabel],
    ["Berlaku untuk", patternLabel],
    ["Periode", `${formatRange(range.start, range.end)}${span ? ` (${span.days} hari)` : ""}`],
  ];

  function membersOf(index: number) {
    if (!employees) return null;
    if (!grouped) return employees;
    const ids = new Set(form.groups[index]?.memberIds ?? []);
    return employees.filter((employee) => ids.has(employee.id));
  }

  return (
    <div className="space-y-5">
      <section aria-labelledby="review-summary" className="space-y-2">
        <h3 id="review-summary" className="text-sm font-semibold text-slate-800">Ringkasan konfigurasi</h3>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm sm:grid-cols-2">
          {rows.map(([label, value]) => <div key={label} className="flex gap-2"><dt className="w-28 shrink-0 text-xs text-slate-500">{label}</dt><dd className="min-w-0 break-words font-medium text-slate-800">{value}</dd></div>)}
          {form.description.trim() && <div className="flex gap-2 sm:col-span-2"><dt className="w-28 shrink-0 text-xs text-slate-500">Deskripsi</dt><dd className="min-w-0 break-words text-slate-700">{form.description.trim()}</dd></div>}
        </dl>
        {employeesError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{employeesError}</p>}
        <div className="space-y-2">
          {units.map((unit, index) => {
            const summary = scheduleSummary(form.pattern, unit.days, unit.dates, range);
            const members = membersOf(index);
            const title = grouped ? unit.label : "Seluruh pegawai jabatan";
            return (
              <div key={unit.key} className="space-y-2 rounded-xl border border-slate-200 p-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <p className="text-sm font-semibold text-slate-800">
                    {title}
                    {members && <span className="ml-2 text-xs font-normal text-slate-500">{members.length} pegawai</span>}
                  </p>
                  <p className="text-xs text-slate-600">{workDayLabel(form, unit, range)} · total jam kerja <b className="text-slate-800">{formatWorkMinutes(summary.minutes)}{form.pattern === "WEEKLY" ? " / minggu" : ""}</b></p>
                </div>
                {!employeesError && <MemberStrip label={`pegawai ${title}`} members={members} />}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="review-preview" className="space-y-2">
        <h3 id="review-preview" className="text-sm font-semibold text-slate-800">Preview jadwal</h3>
        <Preview form={form} units={units} range={range} />
      </section>
    </div>
  );
}
