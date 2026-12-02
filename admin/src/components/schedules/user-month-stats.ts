import type { AttendanceReportItem } from "@/components/reports/types";
import { shiftMinutes } from "./month-grid";
import type { DayEntry } from "./types";

export type DayTag = { key: string; label: string; title: string; tone: string };

const TONE = {
  info: "bg-blue-100 text-blue-700 ring-blue-200",
  success: "bg-emerald-100 text-emerald-700 ring-emerald-200",
  danger: "bg-red-100 text-red-700 ring-red-200",
  warning: "bg-amber-100 text-amber-800 ring-amber-300",
  sick: "bg-rose-100 text-rose-700 ring-rose-200",
  leave: "bg-sky-100 text-sky-700 ring-sky-200",
  overtime: "bg-violet-100 text-violet-700 ring-violet-200",
  muted: "bg-slate-200 text-slate-600 ring-slate-300",
};

/** LAINNYA pada data cuti ditampilkan sebagai "Cuti". */
export const LEAVE_LABEL = { SAKIT: "Sakit", IZIN: "Izin", LAINNYA: "Cuti" } as const;
const LEAVE_TONE = { SAKIT: TONE.sick, IZIN: TONE.warning, LAINNYA: TONE.leave } as const;

export function overtimeMinutes(entry: DayEntry) {
  return entry.overtimes.reduce((sum, item) => sum + shiftMinutes(item.startTime, item.endTime), 0);
}

function minutesText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}j` : `${hours}j${rest}m`;
}

export function isWorkDay(entry: DayEntry) {
  return !entry.leave && !entry.isDayOff && entry.shifts.length > 0;
}

export function dayTags(entry: DayEntry, attendances: AttendanceReportItem[], today: string): DayTag[] {
  const tags: DayTag[] = [];

  if (entry.leave) {
    const type = entry.leave.type;
    tags.push({ key: "leave", label: LEAVE_LABEL[type], title: `${LEAVE_LABEL[type]} (disetujui)`, tone: LEAVE_TONE[type] });
  } else if (entry.isDayOff) {
    tags.push({ key: "off", label: "Libur", title: "Hari libur", tone: TONE.muted });
  }

  if (attendances.length > 0) {
    tags.push({ key: "present", label: "Masuk", title: attendances.map((item) => `${item.shift.name}: masuk ${new Date(item.checkInAt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`).join("\n"), tone: TONE.info });
    const late = attendances.filter((item) => item.status === "LATE");
    if (late.length > 0) {
      const total = late.reduce((sum, item) => sum + item.lateMinutes, 0);
      tags.push({ key: "late", label: `Telat ${minutesText(total)}`, title: late.map((item) => `${item.shift.name}: terlambat ${item.lateMinutes} menit`).join("\n"), tone: TONE.danger });
    }
    if (late.length < attendances.length) tags.push({ key: "ontime", label: "Tepat", title: "Masuk tepat waktu", tone: TONE.success });
  } else if (isWorkDay(entry) && entry.date < today) {
    tags.push({ key: "absent", label: "Alpa", title: "Terjadwal kerja tetapi tidak ada absensi", tone: TONE.danger });
  }

  const overtime = overtimeMinutes(entry);
  if (overtime > 0) {
    tags.push({ key: "overtime", label: `Lembur ${minutesText(overtime)}`, title: entry.overtimes.map((item) => `${item.startTime}–${item.endTime}`).join(", "), tone: TONE.overtime });
  }

  return tags;
}

export function computeMonthStats(entries: DayEntry[], attendances: AttendanceReportItem[], month: string) {
  let workDays = 0, workMinutes = 0, overtime = 0, izin = 0, sakit = 0, cuti = 0;

  for (const entry of entries) {
    if (!entry.date.startsWith(month)) continue;
    overtime += overtimeMinutes(entry);
    if (entry.leave) {
      if (entry.leave.type === "IZIN") izin += 1;
      else if (entry.leave.type === "SAKIT") sakit += 1;
      else cuti += 1;
    }
    if (isWorkDay(entry)) {
      workDays += 1;
      for (const shift of entry.shifts) workMinutes += shiftMinutes(shift.startTime, shift.endTime);
    }
  }

  const monthAttendance = attendances.filter((item) => item.date.startsWith(month));
  const lateMinutes = monthAttendance.reduce((sum, item) => sum + (item.status === "LATE" ? item.lateMinutes : 0), 0);
  const present = new Set(monthAttendance.map((item) => item.date)).size;

  return { workDays, workMinutes, overtime, lateMinutes, izin, sakit, cuti, present };
}
