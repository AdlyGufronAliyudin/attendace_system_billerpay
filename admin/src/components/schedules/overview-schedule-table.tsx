"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { DAY_SHORT, formatDateID, parseISODate } from "@/lib/dates";
import { EmployeeAvatar } from "@/components/employees/employee-avatar";
import { Skeleton } from "@/components/ui/skeleton";
import type { AttendanceByUser } from "./attendance-api";
import { DayCell } from "./day-cell";
import type { DayEntry, EmployeeLite, ScheduleRow } from "./types";

export type TableMode = "week" | "month";

const NO_COL = 48;
const NAME_COL = 248;
const MONTH_DAY_COL = 76;
const ARROW_COL = 44;

const arrowButton =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-white transition hover:bg-blue-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white";

export function OverviewScheduleTable({
  mode,
  rows,
  dates,
  today,
  loading,
  startNumber,
  attendanceByUser,
  canGoBack,
  onPreviousWeek,
  onNextWeek,
  onOpenUser,
  onPickDay,
}: {
  mode: TableMode;
  rows: ScheduleRow[];
  dates: string[];
  today: string;
  loading: boolean;
  startNumber: number;
  attendanceByUser: AttendanceByUser | null;
  canGoBack: boolean;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
  onOpenUser: (user: EmployeeLite) => void;
  onPickDay: (user: EmployeeLite, entry: DayEntry) => void;
}) {
  const week = mode === "week";
  const showBack = week && canGoBack;
  const leadingCols = 2 + (showBack ? 1 : 0);
  const totalCols = leadingCols + dates.length + (week ? 1 : 0);
  const tableStyle = week
    ? { minWidth: 1100 }
    : { width: NO_COL + NAME_COL + dates.length * MONTH_DAY_COL, minWidth: "100%" };

  return (
    <table className="w-full table-fixed border-collapse text-left text-sm" style={tableStyle} aria-busy={loading}>
      <colgroup>
        <col style={{ width: NO_COL }} />
        <col style={{ width: NAME_COL }} />
        {showBack && <col style={{ width: ARROW_COL }} />}
        {dates.map((date) => <col key={date} style={week ? undefined : { width: MONTH_DAY_COL }} />)}
        {week && <col style={{ width: ARROW_COL }} />}
      </colgroup>

      <thead className="sticky top-0 z-20 bg-blue-600 text-white">
        <tr>
          <th rowSpan={2} scope="col" className="sticky left-0 z-30 border-b border-r border-blue-500 bg-blue-600 px-1 text-center text-xs font-semibold uppercase tracking-wide">
            No
          </th>
          <th rowSpan={2} scope="col" style={{ left: NO_COL }} className="sticky z-30 border-b border-r border-blue-500 bg-blue-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide">
            Nama
          </th>

          {showBack && (
            <th rowSpan={2} className="border-b border-r border-blue-500 bg-blue-600 px-1 text-center">
              <button type="button" onClick={onPreviousWeek} title="Lihat 7 hari sebelumnya" aria-label="Lihat minggu sebelumnya" className={arrowButton}>
                <ChevronLeft size={20} />
              </button>
            </th>
          )}

          {dates.map((date) => {
            const weekday = parseISODate(date).getDay();
            const isToday = date === today;
            return week ? (
              <th key={date} scope="col" className={`px-2 pb-0.5 pt-2 text-center text-[11px] font-semibold uppercase tracking-wide ${isToday ? "bg-blue-700" : ""}`}>
                {formatDateID(date, { weekday: "long" })}
              </th>
            ) : (
              <th key={date} scope="col" className={`px-1 pb-0 pt-2 text-center text-[10px] font-semibold uppercase tracking-wide ${isToday ? "bg-blue-700" : ""} ${weekday === 0 || weekday === 6 ? "text-red-200" : "text-blue-100"}`}>
                {DAY_SHORT[weekday]}
              </th>
            );
          })}

          {week && (
            <th rowSpan={2} className="sticky right-0 z-30 border-b border-l border-blue-500 bg-blue-600 px-1 text-center">
              <button type="button" onClick={onNextWeek} title="Lihat 7 hari berikutnya" aria-label="Lihat minggu berikutnya" className={arrowButton}>
                <ChevronRight size={20} />
              </button>
            </th>
          )}
        </tr>

        <tr>
          {dates.map((date) => {
            const isToday = date === today;
            return week ? (
              <th key={date} scope="col" className={`border-b border-blue-700 px-2 pb-2 pt-0.5 text-center text-xs font-medium ${isToday ? "bg-blue-700 font-bold" : ""}`}>
                {formatDateID(date, { day: "numeric", month: "short" })}
              </th>
            ) : (
              <th key={date} scope="col" aria-label={formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} className={`border-b border-blue-700 px-1 pb-2 pt-0.5 text-center ${isToday ? "bg-blue-700" : ""}`}>
                <span className={`inline-flex size-6 items-center justify-center rounded-full text-xs tabular-nums ${isToday ? "bg-white font-bold text-blue-700" : "font-semibold text-white"}`}>
                  {Number(date.slice(8))}
                </span>
              </th>
            );
          })}
        </tr>
      </thead>

      <tbody>
        {rows.length === 0 ? (
          loading ? (
            Array.from({ length: 6 }, (_, index) => (
              <tr key={index} className="border-b border-slate-100">
                <td className="sticky left-0 z-10 border-r border-slate-100 bg-white" />
                <td style={{ left: NO_COL }} className="sticky z-10 border-r border-slate-100 bg-white px-4 py-3"><Skeleton className="h-9 w-40" /></td>
                {showBack && <td className="border-r border-slate-100 bg-slate-50/50" />}
                {dates.map((date) => <td key={date} className="p-0.5"><Skeleton className={week ? "h-20 w-full" : "h-14 w-full"} /></td>)}
                {week && <td className="sticky right-0 border-l border-slate-100 bg-slate-50/50" />}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={totalCols} className="px-4 py-12 text-center text-sm text-slate-500">Tidak ada pegawai untuk ditampilkan.</td>
            </tr>
          )
        ) : (
          rows.map((row, rowIndex) => {
            const byDate = new Map(row.days.map((entry) => [entry.date, entry]));
            const userAttendance = attendanceByUser?.get(row.user.id) ?? null;

            return (
              <tr key={row.user.id} className="border-b border-slate-100 last:border-b-0">
                <td className="sticky left-0 z-10 border-r border-slate-100 bg-white px-1 text-center align-middle text-xs font-medium tabular-nums text-slate-500">
                  {startNumber + rowIndex + 1}
                </td>

                <td style={{ left: NO_COL }} className="sticky z-10 border-r border-slate-100 bg-white p-0 align-middle">
                  <button
                    type="button"
                    onClick={() => onOpenUser(row.user)}
                    title="Lihat detail jadwal pegawai"
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                  >
                    <EmployeeAvatar userId={row.user.id} photoKey={row.user.photoKey} name={row.user.nama} className="h-9 w-9 rounded-full" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-slate-800">{row.user.nama}</span>
                      <span className="block truncate text-xs text-slate-500">
                        {row.user.employeeCode}
                        {row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}
                      </span>
                    </span>
                  </button>
                </td>

                {showBack && <td className="border-r border-slate-100 bg-slate-50/50" />}

                {dates.map((date) => {
                  const entry = byDate.get(date);
                  const weekday = parseISODate(date).getDay();
                  return (
                    <td key={date} className={`p-0.5 align-middle ${date === today ? "bg-blue-50/70" : !week && (weekday === 0 || weekday === 6) ? "bg-slate-50" : ""}`}>
                      <DayCell
                        size={week ? "md" : "sm"}
                        heightClass={week ? "h-20" : undefined}
                        pastStatus={false}
                        entry={entry}
                        attendances={userAttendance ? userAttendance.get(date) ?? [] : null}
                        today={today}
                        label={`Atur jadwal ${row.user.nama}, ${formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
                        onClick={entry ? () => onPickDay(row.user, entry) : undefined}
                      />
                    </td>
                  );
                })}

                {week && <td className="sticky right-0 z-10 border-l border-slate-100 bg-slate-50/50" />}
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}