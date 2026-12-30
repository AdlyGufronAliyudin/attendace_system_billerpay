"use client";

import type { ReactNode } from "react";
import { CalendarOff } from "lucide-react";
import { CALENDAR_THEME, tintOf } from "@/shared/components/calendar/calendar-theme";
import { DayTile } from "@/shared/components/calendar/day-tile";
import { parseISODate } from "@/shared/lib/dates";

/**
 * Sel dan legenda kalender template shift. Dipakai editor template, preview review,
 * dan kalender detail template. Kerangka kalendernya ada di shared/components/calendar.
 */

export function isoWeekday(date: string) {
  return ((parseISODate(date).getDay() + 6) % 7) + 1;
}

export type CellShift = { key: string | number; name: string; startTime: string; endTime: string; color: string };
export type CellState = "work" | "off" | "unset" | "outside";

/** Sel kalender pola template; tampilannya berasal dari DayTile (sama dengan kalender jadwal). */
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
  const chips = state === "work"
    ? shifts.map((shift) => ({ key: shift.key, label: shift.name.trim() || "Shift", detail: `${shift.startTime}–${shift.endTime}`, color: shift.color }))
    : state === "off"
      ? [{ key: "off", label: "Libur", color: CALENDAR_THEME.offColor, icon: CalendarOff }]
      : [];
  const summary = state === "outside" ? "Di luar masa berlaku" : chips.map((chip) => [chip.label, "detail" in chip ? chip.detail : ""].join(" ").trim()).join(", ") || "Belum diatur";

  return (
    <DayTile
      day={day}
      chips={chips}
      emptyText="Belum diatur"
      today={today}
      selected={selected}
      outside={state === "outside"}
      disabled={disabled}
      title={title ?? `${day}: ${summary}`}
      onClick={state === "outside" ? undefined : onClick}
    />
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
          <span className="size-3 rounded" style={{ backgroundColor: tintOf(shift.color), boxShadow: `inset ${CALENDAR_THEME.accentWidth}px 0 0 ${shift.color}` }} />{shift.name.trim() || "Shift"} <span className="tabular-nums text-slate-500">{shift.startTime}–{shift.endTime}</span>
        </span>
      ))}
      <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ backgroundColor: tintOf(CALENDAR_THEME.offColor), boxShadow: `inset ${CALENDAR_THEME.accentWidth}px 0 0 ${CALENDAR_THEME.offColor}` }} />Libur</span>
      {showUnset && <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded border border-dashed border-slate-400 bg-white" />Belum diatur</span>}
      {children}
    </div>
  );
}
