"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { parseISODate } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { WEEKDAYS, contrastText } from "@/features/shift-templates/types";

/**
 * Bahan dasar kalender bulanan untuk modul shift & jadwal.
 * Editor template, preview review, dan kalender detail template memakai
 * komponen yang sama supaya tinggi sel, header hari, badge tanggal, warna,
 * dan legenda selalu konsisten.
 */

export function isoWeekday(date: string) {
  return ((parseISODate(date).getDay() + 6) % 7) + 1;
}

export const CELL_MIN_HEIGHT = "min-h-[84px]";

export type CellShift = { key: string | number; name: string; startTime: string; endTime: string; color: string; note?: string };
export type CellState = "work" | "off" | "unset" | "outside";

export function WeekdayHeader() {
  return (
    <>
      {WEEKDAYS.map((weekday) => (
        <div key={weekday.value} className={`py-1 text-center text-[11px] font-semibold uppercase tracking-wide ${weekday.value >= 6 ? "text-red-500" : "text-slate-500"}`}>{weekday.short}</div>
      ))}
    </>
  );
}

export function CalendarGrid({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-2 [scrollbar-width:thin] ${className}`}>
      <div className="grid min-w-[560px] grid-cols-7 gap-1.5">
        <WeekdayHeader />
        {children}
      </div>
    </div>
  );
}

export function DayNumber({ day, today = false }: { day: number; today?: boolean }) {
  return (
    <span className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${today ? "bg-blue-600 text-white" : "bg-white/85 text-slate-700"}`}>{day}</span>
  );
}

export function BlankCell() {
  return <div aria-hidden="true" className={`${CELL_MIN_HEIGHT} rounded-lg border border-dashed border-slate-200`} />;
}

export function DayCell({
  day,
  state,
  shifts = [],
  today = false,
  selected = false,
  disabled = false,
  title,
  onClick,
}: {
  day: number;
  state: CellState;
  shifts?: CellShift[];
  today?: boolean;
  selected?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
}) {
  if (state === "outside") {
    return <div title={title ?? "Di luar masa berlaku"} className={`${CELL_MIN_HEIGHT} rounded-lg border border-dashed border-slate-200 p-1.5 text-[11px] text-slate-300`}>{day}</div>;
  }

  const work = state === "work" && shifts.length > 0;
  const surface = work ? "border-transparent" : state === "off" ? "border-slate-300 bg-slate-200" : "border-dashed border-slate-300 bg-white";
  const ring = selected || today ? "ring-2 ring-blue-600 ring-offset-1" : "";
  const label = title ?? `${day}: ${work ? shifts.map((shift) => `${shift.name.trim() || "Shift"} ${shift.startTime}–${shift.endTime}`).join(", ") : state === "off" ? "Libur" : "Belum diatur"}`;

  const content = (
    <>
      {work && <span className="absolute inset-0 flex flex-col" aria-hidden="true">{shifts.map((shift) => <span key={shift.key} className="flex-1" style={{ backgroundColor: shift.color }} />)}</span>}
      <span className="relative px-1.5 pt-1"><DayNumber day={day} today={today} /></span>
      <span className="relative mt-auto flex flex-col gap-0.5 px-1.5 pb-1.5">
        {work
          ? shifts.map((shift) => (
            <span key={shift.key} className="leading-tight" style={{ color: contrastText(shift.color) }}>
              <span className="block truncate text-[11px] font-bold">{shift.name.trim() || "Shift"}</span>
              <span className="block text-[10px] tabular-nums opacity-90">{shift.startTime}–{shift.endTime}</span>
              {shift.note && <span className="block truncate text-[10px] opacity-90">{shift.note}</span>}
            </span>
          ))
          : state === "off"
            ? <span className="text-[11px] font-bold text-slate-600">Libur</span>
            : <span className="text-[11px] text-slate-400">Belum diatur</span>}
      </span>
    </>
  );

  const base = `relative flex ${CELL_MIN_HEIGHT} flex-col overflow-hidden rounded-lg border text-left ${surface} ${ring}`;

  if (!onClick) return <div title={label} className={base}>{content}</div>;
  return (
    <button type="button" title={label} disabled={disabled} aria-pressed={selected} onClick={onClick} className={`${base} transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-60`}>
      {content}
    </button>
  );
}

export type LegendShift = { name: string; startTime: string; endTime: string; color: string };

export function uniqueShifts(list: LegendShift[]): LegendShift[] {
  const map = new Map<string, LegendShift>();
  list.forEach((shift) => map.set(`${shift.name.trim()}|${shift.startTime}|${shift.endTime}`, shift));
  return [...map.values()];
}

export function CalendarLegend({ shifts, showUnset = false, children }: { shifts: LegendShift[]; showUnset?: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600" aria-label="Keterangan warna">
      {shifts.map((shift) => (
        <span key={`${shift.name}|${shift.startTime}|${shift.endTime}`} className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded" style={{ backgroundColor: shift.color }} />{shift.name.trim() || "Shift"} <span className="tabular-nums text-slate-400">{shift.startTime}–{shift.endTime}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-slate-200 ring-1 ring-slate-300" />Libur</span>
      {showUnset && <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded border border-dashed border-slate-400 bg-white" />Belum diatur</span>}
      {children}
    </div>
  );
}

export function MonthNav({
  label,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  onToday,
  todayDisabled = false,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  canPrev?: boolean;
  canNext?: boolean;
  onToday?: () => void;
  todayDisabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Button type="button" size="sm" variant="secondary" onClick={onPrev} disabled={!canPrev} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
      <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-700" aria-live="polite">{label}</span>
      <Button type="button" size="sm" variant="secondary" onClick={onNext} disabled={!canNext} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
      {onToday && <Button type="button" size="sm" variant="secondary" onClick={onToday} disabled={todayDisabled}>Bulan ini</Button>}
    </div>
  );
}
