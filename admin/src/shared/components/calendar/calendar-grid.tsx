import type { ReactNode } from "react";
import { CALENDAR_THEME } from "@/shared/components/calendar/calendar-theme";

/**
 * Kerangka kalender bulanan: header hari, grid, nomor tanggal, dan sel kosong.
 * Warna dan ukuran diatur di calendar-theme.ts.
 */

export const WEEKDAY_HEAD = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];

export function CalendarGrid({ children, className = "", busy }: { children: ReactNode; className?: string; busy?: boolean }) {
  return (
    <div className={`overflow-auto rounded-xl border border-slate-200 bg-slate-50/60 ${className}`} aria-busy={busy}>
      <div className="grid min-w-[640px] grid-cols-7 gap-1 px-1.5 pb-1.5">
        {WEEKDAY_HEAD.map((label, index) => (
          <div key={label} className={`sticky top-0 z-10 bg-slate-50 pb-1 pt-2 text-center text-micro font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-500" : "text-slate-500"}`}>{label}</div>
        ))}
        {children}
      </div>
    </div>
  );
}

export function DayNumber({ day, today = false }: { day: number; today?: boolean }) {
  return (
    <span className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-micro font-bold tabular-nums ${today ? "bg-brand-600 text-white" : "text-slate-600"}`}>{day}</span>
  );
}

/** Tanggal di luar bulan yang sedang dilihat. */
export function BlankCell({ day }: { day?: number }) {
  return (
    <div aria-hidden="true" className={`${CALENDAR_THEME.cellHeight.md} ${CALENDAR_THEME.radius.md} p-1.5 text-micro text-slate-300`}>{day}</div>
  );
}
