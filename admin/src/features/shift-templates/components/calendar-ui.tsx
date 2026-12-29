"use client";

import type { ReactNode } from "react";
import { BlankCell, CELL_MIN_HEIGHT, CELL_RADIUS, DayNumber, TODAY_RING } from "@/shared/components/calendar/calendar-grid";
import { parseISODate } from "@/shared/lib/dates";
import { contrastText } from "@/features/shift-templates/types";

/**
 * Sel dan legenda kalender template shift. Dipakai editor template, preview review,
 * dan kalender detail template. Kerangka kalendernya ada di shared/components/calendar.
 */

export function isoWeekday(date: string) {
  return ((parseISODate(date).getDay() + 6) % 7) + 1;
}

export type CellShift = { key: string | number; name: string; startTime: string; endTime: string; color: string; note?: string };
export type CellState = "work" | "off" | "unset" | "outside";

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
    return <BlankCell day={day} title={title ?? "Di luar masa berlaku"} />;
  }

  const work = state === "work" && shifts.length > 0;
  const surface = work ? "border-transparent" : state === "off" ? "border-slate-300 bg-slate-200" : "border-dashed border-slate-300 bg-white";
  const ring = selected || today ? TODAY_RING : "";
  const label = title ?? `${day}: ${work ? shifts.map((shift) => `${shift.name.trim() || "Shift"} ${shift.startTime}–${shift.endTime}`).join(", ") : state === "off" ? "Libur" : "Belum diatur"}`;

  const content = (
    <>
      {work && <span className="absolute inset-0 flex flex-col" aria-hidden="true">{shifts.map((shift) => <span key={shift.key} className="flex-1" style={{ backgroundColor: shift.color }} />)}</span>}
      <span className="relative px-1.5 pt-1"><DayNumber day={day} today={today} /></span>
      <span className="relative mt-auto flex flex-col gap-0.5 px-1.5 pb-1.5">
        {work
          ? shifts.map((shift) => (
            <span key={shift.key} className="leading-tight" style={{ color: contrastText(shift.color) }}>
              <span className="block truncate text-micro font-bold">{shift.name.trim() || "Shift"}</span>
              <span className="block text-micro tabular-nums opacity-90">{shift.startTime}–{shift.endTime}</span>
              {shift.note && <span className="block truncate text-micro opacity-90">{shift.note}</span>}
            </span>
          ))
          : state === "off"
            ? <span className="text-micro font-bold text-slate-600">Libur</span>
            : <span className="text-micro text-slate-500">Belum diatur</span>}
      </span>
    </>
  );

  const base = `relative flex ${CELL_MIN_HEIGHT} flex-col overflow-hidden ${CELL_RADIUS} border text-left ${surface} ${ring}`;

  if (!onClick) return <div title={label} className={base}>{content}</div>;
  return (
    <button type="button" title={label} disabled={disabled} aria-pressed={selected} onClick={onClick} className={`${base} transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60`}>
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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-micro text-slate-600" aria-label="Keterangan warna">
      {shifts.map((shift) => (
        <span key={`${shift.name}|${shift.startTime}|${shift.endTime}`} className="inline-flex items-center gap-1.5">
          <span className="size-3 rounded" style={{ backgroundColor: shift.color }} />{shift.name.trim() || "Shift"} <span className="tabular-nums text-slate-500">{shift.startTime}–{shift.endTime}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-slate-200 ring-1 ring-slate-300" />Libur</span>
      {showUnset && <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded border border-dashed border-slate-400 bg-white" />Belum diatur</span>}
      {children}
    </div>
  );
}
