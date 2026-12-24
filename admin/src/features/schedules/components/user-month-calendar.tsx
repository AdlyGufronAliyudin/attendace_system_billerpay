"use client";

import { useMemo } from "react";
import { formatDateID } from "@/shared/lib/dates";
import type { AttendanceReportItem } from "@/features/reports/types";
import { groupAttendanceByDate } from "@/features/schedules/api/attendance-api";
import { DayCell } from "@/features/schedules/components/day-cell";
import { MonthPicker, MonthStepper } from "@/features/schedules/components/month-navigator";
import { monthGrid } from "@/features/schedules/utils/month-grid";
import type { DayEntry } from "@/features/schedules/types";

const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export function UserMonthCalendar({
  month,
  entries,
  attendances,
  attendanceKnown,
  today,
  loading,
  onMonthChange,
  onPickDay,
}: {
  month: string;
  entries: DayEntry[];
  attendances: AttendanceReportItem[];
  /** false bila absensi gagal dimuat: tanggal lampau tidak dilabeli "Alpa". */
  attendanceKnown: boolean;
  today: string;
  loading: boolean;
  onMonthChange: (month: string) => void;
  onPickDay: (entry: DayEntry) => void;
}) {
  const grid = useMemo(() => monthGrid(month), [month]);
  const byDate = useMemo(() => new Map(entries.map((entry) => [entry.date, entry])), [entries]);
  const attendanceByDate = useMemo(() => groupAttendanceByDate(attendances), [attendances]);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MonthPicker month={month} today={today} onChange={onMonthChange} />
        <MonthStepper month={month} today={today} onChange={onMonthChange} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5" aria-busy={loading}>
        <div className="grid min-w-[720px] grid-cols-7 gap-1">
          {WEEKDAY_HEAD.map((label, index) => <div key={label} className={`py-0.5 text-center text-[10px] font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-500" : "text-slate-500"}`}>{label}</div>)}
          {grid.map((date) => {
            const dayNumber = Number(date.slice(8));
            if (!date.startsWith(month)) {
              return <div key={date} className="h-24 rounded-md border border-dashed border-slate-200 p-1 text-[10px] text-slate-300">{dayNumber}</div>;
            }
            const entry = byDate.get(date);
            return (
              <DayCell
                key={date}
                size="md"
                entry={entry}
                attendances={attendanceKnown ? attendanceByDate.get(date) ?? [] : null}
                today={today}
                dayNumber={dayNumber}
                label={`Atur jadwal ${formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
                onClick={entry ? () => onPickDay(entry) : undefined}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
