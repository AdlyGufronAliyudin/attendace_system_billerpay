"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, ChevronDown, Copy } from "lucide-react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { BlankCell, CalendarGrid, CalendarLegend, DayCell, MonthNav, isoWeekday, uniqueShifts } from "@/features/shift-templates/components/calendar-ui";
import { ShiftInlineEditor } from "@/features/shift-templates/components/shift-inline-editor";
import { shiftDate } from "@/features/shift-templates/utils/template-form";
import { WEEKDAYS, cloneDrafts, draftError, draftMinutes, formatWorkMinutes, monthLabel, newShiftDraft } from "@/features/shift-templates/types";
import type { ShiftDraft } from "@/features/shift-templates/types";

export type DayDraft = { weekday: number; work: boolean; shifts: ShiftDraft[] };
export type DateMap = Record<string, ShiftDraft[]>;

function Collapse({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  // Isi tetap dirender selama animasi menutup, lalu dilepas setelah selesai.
  const [rendered, setRendered] = useState(open);
  if (open && !rendered) setRendered(true);

  return (
    <div
      id={id}
      inert={!open}
      onTransitionEnd={(event) => { if (!open && event.target === event.currentTarget) setRendered(false); }}
      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
    >
      <div className="-mx-1 min-h-0 overflow-hidden px-1">
        {rendered && <div className="pb-1 pt-2.5">{children}</div>}
      </div>
    </div>
  );
}

export function WeeklyEditor({ days, onChange, disabled, showPatternSummary = true }: { days: DayDraft[]; onChange: (next: DayDraft[]) => void; disabled?: boolean; showPatternSummary?: boolean }) {
  const [openDay, setOpenDay] = useState<number | null>(null);

  function update(weekday: number, patch: Partial<DayDraft>) {
    onChange(days.map((day) => (day.weekday === weekday ? { ...day, ...patch } : day)));
  }

  function toggle(day: DayDraft, work: boolean) {
    update(day.weekday, { work, shifts: work ? (day.shifts.length > 0 ? day.shifts.slice(0, 1) : [newShiftDraft()]) : day.shifts });
    setOpenDay(work && day.shifts.length === 0 ? day.weekday : work ? openDay : openDay === day.weekday ? null : openDay);
  }

  const workDays = days.filter((day) => day.work).length;
  const totalMinutes = days.reduce((total, day) => total + (day.work ? day.shifts.slice(0, 1).reduce((sum, shift) => sum + draftMinutes(shift), 0) : 0), 0);
  const offDays = days.length - workDays;

  return (
    <div className="space-y-3">
      {showPatternSummary && (
        <div className="rounded-lg border border-brand-100 bg-brand-50/70 px-3 py-2 text-xs text-brand-800">
          <b>Ringkasan pola:</b> {workDays} hari kerja, {offDays} hari libur. <b>Total jam kerja per minggu: {formatWorkMinutes(totalMinutes)}</b>.
        </div>
      )}
      <p className="text-xs font-medium text-slate-600">Jadwal Mingguan* <span className="font-normal text-slate-500">· centang hari masuk, sisanya libur</span></p>
      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
        {WEEKDAYS.map((weekday) => {
          const day = days.find((item) => item.weekday === weekday.value)!;
          const shift = day.work ? day.shifts[0] : undefined;
          const expanded = day.work && openDay === weekday.value;
          const minutes = shift ? draftMinutes(shift) : 0;
          const problem = shift ? draftError(shift) : null;
          const panelId = `jadwal-shift-${weekday.value}`;
          return (
            <div key={weekday.value} className="px-3 py-2.5">
              <div className="flex items-center gap-3">
                <label className="flex w-28 shrink-0 cursor-pointer items-start gap-2">
                  <input type="checkbox" checked={day.work} disabled={disabled} onChange={(event) => toggle(day, event.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
                  <span>
                    <span className="block text-sm font-semibold text-slate-700">{weekday.label}</span>
                    <span className={`block text-micro ${!day.work ? "text-slate-500" : problem ? "font-medium text-red-600" : "text-brand-600"}`}>{!day.work ? "Libur" : problem ? "Tidak valid" : "Kerja"}</span>
                  </span>
                </label>
                {shift ? (
                  <button
                    type="button"
                    disabled={disabled}
                    aria-expanded={expanded}
                    aria-controls={panelId}
                    onClick={() => setOpenDay(expanded ? null : weekday.value)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 self-stretch rounded-lg px-2 py-1 text-left !text-xs text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-default disabled:opacity-60"
                  >
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800"><span className="size-2.5 rounded-full" style={{ backgroundColor: shift.color }} />{shift.name.trim() || "Shift belum diberi nama"}</span>
                      <span className="tabular-nums">{shift.startTime} – {shift.endTime}</span>
                      <span>Total jam kerja: <b className="text-slate-800">{minutes > 0 ? formatWorkMinutes(minutes) : "-"}</b></span>
                      {problem && <span className="text-red-600">{problem}</span>}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-slate-500 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`} />
                  </button>
                ) : <span className="min-w-0 flex-1 px-2 text-xs text-slate-500">Tidak ada jadwal kerja.</span>}
              </div>
              <Collapse open={expanded} id={panelId}>
                <ShiftInlineEditor value={day.shifts} onChange={(shifts) => update(weekday.value, { shifts })} disabled={disabled} />
              </Collapse>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MonthCalendarEditor({
  month,
  rangeStart,
  rangeEnd,
  dates,
  onChange,
  disabled,
}: {
  month: string;
  rangeStart: string;
  rangeEnd: string;
  dates: DateMap;
  onChange: (next: DateMap) => void;
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const anchor = useMemo(() => parseISODate(`${month}-01`), [month]);
  const cells = useMemo(() => {
    const start = startOfWeek(startOfMonth(anchor));
    const end = addDays(startOfWeek(endOfMonth(anchor)), 6);
    return eachISODate(start, end);
  }, [anchor]);

  const inMonthDates = cells.filter((date) => date.startsWith(month) && date >= rangeStart && date <= rangeEnd);
  const workCount = inMonthDates.filter((date) => dates[date]).length;
  const totalMinutes = inMonthDates.reduce((total, date) => total + (dates[date]?.slice(0, 1).reduce((sum, shift) => sum + draftMinutes(shift), 0) ?? 0), 0);
  const activeDate = selected && selected.startsWith(month) ? selected : null;

  function setDate(date: string, shifts: ShiftDraft[] | null) {
    const next = { ...dates };
    if (shifts) next[date] = shifts.slice(0, 1);
    else delete next[date];
    onChange(next);
  }

  function copyToSameWeekday(date: string) {
    const source = dates[date];
    const next = { ...dates };
    for (const other of inMonthDates) {
      if (other === date || isoWeekday(other) !== isoWeekday(date)) continue;
      if (source) next[other] = cloneDrafts(source.slice(0, 1));
      else delete next[other];
    }
    onChange(next);
  }

  function copyToNext7Days(date: string) {
    const source = dates[date];
    const next = { ...dates };
    let copied = 0;
    for (let offset = 1; offset <= 7; offset += 1) {
      const target = shiftDate(date, offset);
      if (target < rangeStart || target > rangeEnd) continue;
      if (source) next[target] = cloneDrafts(source.slice(0, 1));
      else delete next[target];
      copied += 1;
    }
    onChange(next);
    setNotice(copied > 0 ? `Jadwal disalin ke ${copied} hari berikutnya.` : "");
  }

  function select(date: string | null) {
    setSelected(date);
    setNotice("");
  }

  function rotatePattern(direction: 1 | -1) {
    if (inMonthDates.length < 2) return;
    const snapshot = inMonthDates.map((date) => dates[date] ? cloneDrafts(dates[date]) : null);
    const next = { ...dates };
    inMonthDates.forEach((date, index) => {
      const sourceIndex = (index - direction + snapshot.length) % snapshot.length;
      const shifts = snapshot[sourceIndex];
      if (shifts) next[date] = cloneDrafts(shifts);
      else delete next[date];
    });
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <span><b className="text-slate-800">{workCount}</b> hari masuk · <b className="text-slate-800">{inMonthDates.length - workCount}</b> libur · total jam kerja <b className="text-slate-800">{formatWorkMinutes(totalMinutes)}</b></span>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-500">Rotasi pola:</span>
          <Button type="button" size="sm" variant="secondary" disabled={disabled || inMonthDates.length < 2} onClick={() => rotatePattern(-1)}>Geser −1 hari</Button>
          <Button type="button" size="sm" variant="secondary" disabled={disabled || inMonthDates.length < 2} onClick={() => rotatePattern(1)}>Geser +1 hari</Button>
        </div>
        <span className="text-slate-500">Klik tanggal untuk mengisi jadwal. Default: libur.</span>
      </div>
      <CalendarGrid>
        {cells.map((date) => {
          const dayNumber = parseISODate(date).getDate();
          if (!date.startsWith(month)) return <BlankCell key={date} />;
          if (date < rangeStart || date > rangeEnd) return <DayCell key={date} day={dayNumber} state="outside" />;
          const shifts = dates[date];
          return <DayCell key={date} day={dayNumber} state={shifts ? "work" : "off"} shifts={shifts} selected={activeDate === date} disabled={disabled} onClick={() => select(date)} />;
        })}
      </CalendarGrid>
      <CalendarLegend shifts={uniqueShifts(inMonthDates.flatMap((date) => dates[date] ?? []))} />

      <Modal open={Boolean(activeDate)} onClose={() => select(null)}
        title={activeDate ? parseISODate(activeDate).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Atur jadwal"}
        description="Atur status hari dan shift untuk tanggal yang dipilih." width="max-w-2xl">
        {activeDate && (
          <div className="space-y-4">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-800">
              <input type="checkbox" checked={Boolean(dates[activeDate])} disabled={disabled} onChange={(event) => setDate(activeDate, event.target.checked ? [newShiftDraft()] : null)} className="size-4 accent-brand-600" />
              Hari kerja
            </label>
            {dates[activeDate]
              ? <ShiftInlineEditor value={dates[activeDate]} onChange={(shifts) => setDate(activeDate, shifts)} disabled={disabled} />
              : <p className="rounded-md bg-slate-100 px-3 py-2 text-xs text-slate-500">Tanggal ini ditetapkan sebagai libur.</p>}
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" variant="secondary" disabled={disabled} onClick={() => copyToSameWeekday(activeDate)}><Copy size={13} />Salin ke semua {WEEKDAYS[isoWeekday(activeDate) - 1].label}</Button>
                  <Button type="button" size="sm" variant="secondary" disabled={disabled || shiftDate(activeDate, 1) > rangeEnd} onClick={() => copyToNext7Days(activeDate)}><Copy size={13} />Salin ke 7 hari ke depan</Button>
                </div>
                <Button type="button" size="sm" onClick={() => select(null)}>Selesai</Button>
              </div>
              {notice && <p role="status" className="text-xs text-emerald-700">{notice}</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export function monthsBetween(startMonth: string, endMonth: string) {
  const result: string[] = [];
  const [startYear, startValue] = startMonth.split("-").map(Number);
  const [endYear, endValue] = endMonth.split("-").map(Number);
  for (let index = startYear * 12 + startValue - 1; index <= endYear * 12 + endValue - 1; index += 1) {
    result.push(`${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`);
  }
  return result;
}

export function MonthlyEditor({ rangeStart, rangeEnd, dates, onChange, disabled }: { rangeStart: string; rangeEnd: string; dates: DateMap; onChange: (next: DateMap) => void; disabled?: boolean }) {
  const months = useMemo(() => monthsBetween(rangeStart.slice(0, 7), rangeEnd.slice(0, 7)), [rangeStart, rangeEnd]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const month = months.includes(selectedMonth) ? selectedMonth : months[0];
  if (!month) return null;
  const index = months.indexOf(month);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-600">Jadwal per Tanggal* <span className="font-normal text-slate-500">· bulan {index + 1} dari {months.length}</span></p>
        <MonthNav label={monthLabel(month)} onPrev={() => setSelectedMonth(months[index - 1])} onNext={() => setSelectedMonth(months[index + 1])} canPrev={index > 0} canNext={index < months.length - 1} />
      </div>
      <MonthCalendarEditor key={month} month={month} rangeStart={rangeStart} rangeEnd={rangeEnd} dates={dates} onChange={onChange} disabled={disabled} />
    </div>
  );
}

export function YearlyEditor({ year, rangeStart, rangeEnd, dates, onChange, disabled }: { year: string; rangeStart: string; rangeEnd: string; dates: DateMap; onChange: (next: DateMap) => void; disabled?: boolean }) {
  const [openMonth, setOpenMonth] = useState<string | null>(null);
  const months = Array.from({ length: 12 }, (_, index) => `${year}-${String(index + 1).padStart(2, "0")}`);

  if (openMonth && openMonth.startsWith(`${year}-`)) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => setOpenMonth(null)}><ArrowLeft size={14} />Semua bulan {year}</Button>
          <span className="text-sm font-semibold capitalize text-slate-700">{monthLabel(openMonth)}</span>
        </div>
        <MonthCalendarEditor key={openMonth} month={openMonth} rangeStart={rangeStart} rangeEnd={rangeEnd} dates={dates} onChange={onChange} disabled={disabled} />
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-slate-600">Jadwal per Bulan* <span className="font-normal text-slate-500">· klik bulan untuk mengatur kalendernya. Default: libur.</span></p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {months.map((month) => {
          const monthDates = Object.keys(dates).filter((date) => date.startsWith(month) && date >= rangeStart && date <= rangeEnd);
          const total = eachISODate(parseISODate(`${month}-01`), endOfMonth(parseISODate(`${month}-01`))).filter((date) => date >= rangeStart && date <= rangeEnd).length;
          return (
            <button key={month} type="button" disabled={disabled || total === 0} onClick={() => setOpenMonth(month)} className="rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-brand-400 hover:bg-brand-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-40">
              <span className="block text-sm font-semibold capitalize text-slate-800">{monthLabel(month).split(" ")[0]}</span>
              <span className={`mt-1 block text-xs ${monthDates.length > 0 ? "font-medium text-brand-700" : "text-slate-500"}`}>{monthDates.length > 0 ? `${monthDates.length} hari masuk` : "Semua libur"}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}