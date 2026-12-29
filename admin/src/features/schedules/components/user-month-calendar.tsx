"use client";

import { useMemo } from "react";
import { formatDateID } from "@/shared/lib/dates";
import type { AttendanceReportItem } from "@/features/reports/types";
import { groupAttendanceByDate } from "@/features/schedules/api/attendance-api";
import { DayCell } from "@/features/schedules/components/day-cell";
import { BlankCell, CalendarGrid } from "@/shared/components/calendar/calendar-grid";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { monthGrid } from "@/features/schedules/utils/month-grid";
import type { DayEntry } from "@/features/schedules/types";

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
      <MonthNavigator month={month} today={today} onChange={onMonthChange} />

      <CalendarGrid busy={loading}>
          {grid.map((date) => {
            const dayNumber = Number(date.slice(8));
            if (!date.startsWith(month)) return <BlankCell key={date} day={dayNumber} />;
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
      </CalendarGrid>
    </div>
  );
}
