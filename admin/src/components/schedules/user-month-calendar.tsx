"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AttendanceReportItem } from "@/components/reports/types";
import { contrastText } from "@/components/shift-schedule/types";
import { monthGrid, monthLabel, shiftMonth } from "./month-grid";
import { dayTags } from "./user-month-stats";
import type { DayEntry } from "./types";

const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function UserMonthCalendar({
  month,
  entries,
  attendances,
  today,
  loading,
  onMonthChange,
  onPickDay,
}: {
  month: string;
  entries: DayEntry[];
  attendances: AttendanceReportItem[];
  today: string;
  loading: boolean;
  onMonthChange: (month: string) => void;
  onPickDay: (entry: DayEntry) => void;
}) {
  const grid = useMemo(() => monthGrid(month), [month]);
  const byDate = useMemo(() => new Map(entries.map((entry) => [entry.date, entry])), [entries]);
  const attendanceByDate = useMemo(() => {
    const map = new Map<string, AttendanceReportItem[]>();
    for (const item of attendances) map.set(item.date, [...(map.get(item.date) ?? []), item]);
    return map;
  }, [attendances]);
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

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5" aria-busy={loading}>
        <div className="grid min-w-[720px] grid-cols-7 gap-1">
          {WEEKDAY_HEAD.map((label, index) => <div key={label} className={`py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-500" : "text-slate-500"}`}>{label}</div>)}
          {grid.map((date) => {
            const dayNumber = Number(date.slice(8));
            if (!date.startsWith(month)) {
              return <div key={date} className="min-h-[92px] rounded-md border border-dashed border-slate-200 p-1 text-[10px] text-slate-300">{dayNumber}</div>;
            }
            const entry = byDate.get(date);
            const isToday = date === today;
            if (!entry) {
              return <div key={date} className={`min-h-[92px] rounded-md border border-dashed border-slate-200 bg-white p-1 text-[10px] text-slate-300 ${loading ? "animate-pulse" : ""}`}>{dayNumber}</div>;
            }

            const hasShifts = !entry.isDayOff && entry.shifts.length > 0;
            const tags = dayTags(entry, attendanceByDate.get(date) ?? [], today);
            const border = entry.leave ? "border-amber-300" : hasShifts || entry.isDayOff ? "border-slate-200" : "border-dashed border-slate-300";
            const badge = (
              <span className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isToday ? "bg-blue-600 text-white" : "bg-white/90 text-slate-700"}`}>{dayNumber}</span>
            );

            return (
              <button
                key={date}
                type="button"
                onClick={() => onPickDay(entry)}
                title={`Atur jadwal · ${date}`}
                className={`flex min-h-[92px] flex-col overflow-hidden rounded-md border bg-white text-left transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${border} ${isToday ? "ring-2 ring-blue-600 ring-offset-1" : ""}`}
              >
                {hasShifts ? entry.shifts.map((shift, index) => (
                  <span key={shift.id} className="flex flex-col gap-0.5 px-1 py-1 leading-tight" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>
                    <span className="flex items-center gap-1">
                      {index === 0 && badge}
                      <span className="truncate text-[10px] font-bold">{shift.name}</span>
                    </span>
                    <span className="block text-center text-[9px] tabular-nums opacity-90">{shift.startTime}–{shift.endTime}</span>
                  </span>
                )) : (
                  <span className={`flex items-center gap-1 px-1 py-1 ${entry.isDayOff ? "bg-slate-200 text-slate-600" : "bg-slate-50 text-slate-400"}`}>
                    {badge}
                    <span className="truncate text-[10px] font-bold">{entry.isDayOff ? "Libur" : "Belum diatur"}</span>
                  </span>
                )}
                <span className="mt-auto flex flex-wrap gap-0.5 px-1 py-1">
                  {tags.map((tag) => <span key={tag.key} title={tag.title} className={`inline-flex h-4 items-center rounded-[3px] px-1 text-[9px] font-semibold leading-none ring-1 ring-inset ${tag.tone}`}>{tag.label}</span>)}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
