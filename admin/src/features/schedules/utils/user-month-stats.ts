import type { AttendanceReportItem } from "@/features/reports/types";
import { todayISO } from "@/shared/lib/dates";
import { buildDayView, isWorkDay, LEGEND_ORDER, overtimeMinutes } from "@/features/schedules/components/day-status";
import type { StatusKey } from "@/features/schedules/components/day-status";
import { shiftMinutes } from "@/features/schedules/utils/month-grid";
import type { DayEntry } from "@/features/schedules/types";

export { isWorkDay, LEAVE_LABEL, overtimeMinutes } from "@/features/schedules/components/day-status";

export function computeMonthStats(
  entries: DayEntry[],
  attendances: AttendanceReportItem[],
  month: string,
  options: { today?: string; attendanceKnown?: boolean } = {},
) {
  const today = options.today ?? todayISO();
  const attendanceKnown = options.attendanceKnown ?? true;
  let workDays = 0, workMinutes = 0, overtime = 0;
  const counts = Object.fromEntries(LEGEND_ORDER.map((key) => [key, 0])) as Record<StatusKey, number>;

  const monthAttendance = attendances.filter((item) => item.date.startsWith(month));
  const byDate = new Map<string, AttendanceReportItem[]>();
  for (const item of monthAttendance) byDate.set(item.date, [...(byDate.get(item.date) ?? []), item]);

  for (const entry of entries) {
    if (!entry.date.startsWith(month)) continue;
    overtime += overtimeMinutes(entry);
    if (isWorkDay(entry)) {
      workDays += 1;
      for (const shift of entry.shifts) workMinutes += shiftMinutes(shift.startTime, shift.endTime);
    }
    // Hitungan legend diturunkan dari tag yang sama dengan yang tampil di kalender, jadi selalu cocok.
    const view = buildDayView(entry, attendanceKnown ? byDate.get(entry.date) ?? [] : null, today);
    for (const tag of view.tags) counts[tag.key] += 1;
  }

  const lateMinutes = monthAttendance.reduce((sum, item) => sum + (item.status === "LATE" ? item.lateMinutes : 0), 0);
  const present = counts.hadir + counts.terlambat;

  return {
    workDays,
    workMinutes,
    overtime,
    lateMinutes,
    present,
    izin: counts.izin,
    sakit: counts.sakit,
    cuti: counts.cuti,
    counts,
    attendanceKnown,
  };
}
