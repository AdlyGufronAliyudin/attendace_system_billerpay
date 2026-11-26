"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { contrastText } from "@/components/shift-schedule/types";
import { monthGrid, monthLabel, shiftMonth } from "./month-grid";
import type { DayEntry } from "./types";

const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function UserMonthCalendar({
  month,
  entries,
  today,
  loading,
  onMonthChange,
  onPickDay,
}: {
  month: string;
  entries: DayEntry[];
  today: string;
  loading: boolean;
  onMonthChange: (month: string) => void;
  onPickDay: (entry: DayEntry) => void;
}) {
  const grid = useMemo(() => monthGrid(month), [month]);
  const byDate = useMemo(() => new Map(entries.map((entry) => [entry.date, entry])), [entries]);
  const thisMonth = today.slice(0, 7);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold capitalize text-slate-700">{monthLabel(month)}</span>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
          <Button variant="secondary" size="sm" onClick={() => onMonthChange(thisMonth)} disabled={month === thisMonth}>Bulan ini</Button>
          <Button variant="secondary" size="sm" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-1.5" aria-busy={loading}>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_HEAD.map((label, index) => <div key={label} className={`py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-500" : "text-slate-500"}`}>{label}</div>)}
          {grid.map((date) => {
            const dayNumber = Number(date.slice(8));
            if (!date.startsWith(month)) {
              return <div key={date} className="min-h-[64px] rounded-md border border-dashed border-slate-200 p-1 text-[10px] text-slate-300">{dayNumber}</div>;
            }
            const entry = byDate.get(date);
            const isToday = date === today;
            if (!entry) {
              return <div key={date} className={`min-h-[64px] rounded-md border border-dashed border-slate-200 bg-white p-1 text-[10px] text-slate-300 ${loading ? "animate-pulse" : ""}`}>{dayNumber}</div>;
            }
            const hasShifts = !entry.leave && !entry.isDayOff && entry.shifts.length > 0;
            const tone = entry.leave ? "border-amber-300 bg-amber-100" : entry.isDayOff ? "border-slate-300 bg-slate-200" : hasShifts ? "border-transparent" : "border-dashed border-slate-300 bg-white";
            return (
              <button
                key={date}
                type="button"
                onClick={() => onPickDay(entry)}
                title={`Atur jadwal · ${date}`}
                className={`relative flex min-h-[64px] flex-col overflow-hidden rounded-md border text-left transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tone} ${isToday ? "ring-2 ring-blue-600 ring-offset-1" : ""}`}
              >
                {hasShifts && <span className="absolute inset-0 flex flex-col" aria-hidden="true">{entry.shifts.map((shift) => <span key={shift.id} className="flex-1" style={{ backgroundColor: shift.color }} />)}</span>}
                <span className="relative flex items-start justify-between px-1 pt-1">
                  <span className={`inline-flex size-4 items-center justify-center rounded-full text-[10px] font-bold ${isToday ? "bg-blue-600 text-white" : "bg-white/85 text-slate-700"}`}>{dayNumber}</span>
                  {entry.overtimes.length > 0 && <span className="rounded bg-violet-600 px-1 text-[8px] font-bold leading-3 text-white" title={entry.overtimes.map((item) => `${item.startTime}-${item.endTime}`).join(", ")}>Lembur</span>}
                </span>
                <span className="relative mt-auto flex flex-col px-1 pb-1">
                  {entry.leave ? <span className="text-[10px] font-bold text-amber-800">{entry.leave.type === "SAKIT" ? "Sakit" : "Izin"}</span>
                    : entry.isDayOff ? <span className="text-[10px] font-bold text-slate-600">Libur</span>
                    : hasShifts ? entry.shifts.map((shift) => <span key={shift.id} className="leading-tight" style={{ color: contrastText(shift.color) }}><span className="block truncate text-[10px] font-bold">{shift.name}</span><span className="block truncate text-[9px] tabular-nums opacity-90">{shift.startTime}–{shift.endTime}</span></span>)
                    : <span className="text-[10px] text-slate-400">Belum diatur</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
