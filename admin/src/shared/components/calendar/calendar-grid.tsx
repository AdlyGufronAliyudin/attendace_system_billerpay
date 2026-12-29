import type { ReactNode } from "react";

/**
 * Bahan dasar semua kalender bulanan: header hari, grid, nomor tanggal, dan sel kosong.
 * Ukuran, radius, dan warna sel diatur di sini agar semua kalender terlihat sama.
 */

export const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

export const CELL_HEIGHT = "h-[88px]";
export const CELL_MIN_HEIGHT = "min-h-[88px]";
export const CELL_RADIUS = "rounded-lg";
export const TODAY_RING = "ring-2 ring-brand-600 ring-offset-1";

export function CalendarGrid({ children, className = "", busy }: { children: ReactNode; className?: string; busy?: boolean }) {
  return (
    <div className={`overflow-auto rounded-lg border border-slate-200 bg-slate-50 ${className}`} aria-busy={busy}>
      <div className="grid min-w-[640px] grid-cols-7 gap-1.5 px-2 pb-2">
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
    <span className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-micro font-bold tabular-nums ${today ? "bg-brand-600 text-white" : "bg-white/85 text-slate-700"}`}>{day}</span>
  );
}

/** Tanggal di luar bulan / masa berlaku. Tanpa `day` hanya berupa kotak kosong. */
export function BlankCell({ day, title }: { day?: number; title?: string }) {
  return (
    <div aria-hidden="true" title={title} className={`${CELL_MIN_HEIGHT} ${CELL_RADIUS} border border-dashed border-slate-200 p-1.5 text-micro text-slate-300`}>{day}</div>
  );
}
