"use client";

import { DAY_SHORT, formatDateID, parseISODate } from "@/shared/lib/dates";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { AttendanceByUser } from "@/features/schedules/api/attendance-api";
import { DayCell } from "@/features/schedules/components/day-cell";
import type { DayEntry, EmployeeLite, ScheduleRow } from "@/features/schedules/types";

const NAME_COL = 224;
const DAY_COL = 76;

/** Tabel jadwal satu bulan penuh: baris = pegawai, kolom = tanggal. Kolom nama dan header menempel saat di-scroll. */
export function OverviewMonthTable({
  rows,
  dates,
  today,
  loading,
  attendanceByUser,
  onOpenUser,
  onPickDay,
}: {
  rows: ScheduleRow[];
  dates: string[];
  today: string;
  loading: boolean;
  /** null = absensi belum dimuat; pegawai yang gagal dimuat bernilai null di dalam map. */
  attendanceByUser: AttendanceByUser | null;
  onOpenUser: (user: EmployeeLite) => void;
  onPickDay: (user: EmployeeLite, entry: DayEntry) => void;
}) {
  return (
    <table
      className="table-fixed border-collapse text-left text-sm"
      style={{ width: NAME_COL + dates.length * DAY_COL, minWidth: "100%" }}
      aria-busy={loading}
    >
      <colgroup>
        <col style={{ width: NAME_COL }} />
        {dates.map((date) => <col key={date} style={{ width: DAY_COL }} />)}
      </colgroup>

      <thead className="table-head sticky top-0 z-20 text-white">
        <tr>
          <th rowSpan={2} scope="col" className="sticky left-0 z-30 border-b border-r border-brand-500 bg-brand-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide">
            Nama
          </th>
          {dates.map((date) => {
            const weekday = parseISODate(date).getDay();
            return (
              <th key={date} scope="col" className={`px-1 pb-0 pt-2 text-center text-micro font-semibold uppercase tracking-wide ${date === today ? "bg-brand-700" : ""} ${weekday === 0 || weekday === 6 ? "text-red-200" : "text-brand-100"}`}>
                {DAY_SHORT[weekday]}
              </th>
            );
          })}
        </tr>
        <tr>
          {dates.map((date) => (
            <th key={date} scope="col" aria-label={formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} className={`border-b border-brand-700 px-1 pb-2 pt-0.5 text-center ${date === today ? "bg-brand-700" : ""}`}>
              <span className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${date === today ? "bg-white font-bold text-brand-700" : "font-semibold text-white"}`}>
                {Number(date.slice(8))}
              </span>
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {rows.length === 0 ? (
          loading ? (
            Array.from({ length: 6 }, (_, index) => (
              <tr key={index} className="border-b border-slate-100">
                <td className="sticky left-0 z-10 border-r border-slate-100 bg-white px-4 py-3"><Skeleton className="h-8 w-40" /></td>
                {dates.map((date) => <td key={date} className="p-0.5"><Skeleton className="h-14 w-full" /></td>)}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={dates.length + 1} className="sticky left-0 px-4 py-12 text-center text-sm text-slate-500">Tidak ada pegawai untuk ditampilkan.</td>
            </tr>
          )
        ) : (
          rows.map((row) => {
            const byDate = new Map(row.days.map((entry) => [entry.date, entry]));
            const userAttendance = attendanceByUser?.get(row.user.id) ?? null;

            return (
              <tr key={row.user.id} className="border-b border-slate-100 last:border-b-0">
                <td className="sticky left-0 z-10 border-r border-slate-100 bg-white p-0 align-middle">
                  <button
                    type="button"
                    onClick={() => onOpenUser(row.user)}
                    title="Lihat detail jadwal pegawai"
                    className="block w-full px-4 py-2 text-left hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
                  >
                    <span className="block truncate font-medium text-slate-800">{row.user.nama}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {row.user.employeeCode}
                      {row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}
                    </span>
                  </button>
                </td>

                {dates.map((date) => {
                  const entry = byDate.get(date);
                  const weekday = parseISODate(date).getDay();
                  return (
                    <td key={date} className={`p-0.5 align-middle ${date === today ? "bg-brand-50/70" : weekday === 0 || weekday === 6 ? "bg-slate-50" : ""}`}>
                      <DayCell
                        size="sm"
                        entry={entry}
                        attendances={userAttendance ? userAttendance.get(date) ?? [] : null}
                        today={today}
                        label={`Atur jadwal ${row.user.nama}, ${formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
                        onClick={entry ? () => onPickDay(row.user, entry) : undefined}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}
