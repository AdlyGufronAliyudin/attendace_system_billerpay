"use client";

import type { AttendanceReportItem } from "@/features/reports/types";
import { contrastText, shiftBackground } from "@/features/shift-templates/types";
import { buildDayView, STATUS_META } from "@/features/schedules/components/day-status";
import type { DayMain } from "@/features/schedules/components/day-status";
import type { DayEntry } from "@/features/schedules/types";

/**
 * Sel kalender jadwal (dipakai tabel bulanan dan kalender detail pegawai).
 *  - ±75% tinggi: blok warna shift. Di kalender detail, tanggal yang sudah lewat tampil abu-abu "Terlewat".
 *  - ±25% tinggi: strip netral berisi kotak-kotak warna kecil sebagai validasi kehadiran (arti warna ada di legend/ringkasan).
 */
export function DayCell({
  entry,
  attendances,
  today,
  size,
  dayNumber,
  label,
  onClick,
  markPast = true,
  heightClass,
}: {
  entry: DayEntry | undefined;
  /** `null` = absensi belum/ gagal dimuat. */
  attendances: AttendanceReportItem[] | null;
  today: string;
  size: "md" | "sm";
  /** Menampilkan nomor tanggal di dalam sel (kalender detail). Tabel bulanan menampilkannya di header kolom. */
  dayNumber?: number;
  label: string;
  onClick?: () => void;
  /** false: tanggal lampau tetap menampilkan jadwal, bukan "Terlewat". Kotak validasi kecil selalu tampil. */
  markPast?: boolean;
  /** Menimpa tinggi bawaan (mis. "h-[76px]"). */
  heightClass?: string;
}) {
  const compact = size === "sm";
  const height = heightClass ?? (compact ? "h-14" : "h-24");

  if (!entry) {
    return (
      <span aria-hidden="true" className={`block animate-pulse rounded-md border border-dashed border-slate-200 bg-slate-50 p-1 text-[10px] text-slate-300 ${height}`}>
        {dayNumber}
      </span>
    );
  }

  const view = buildDayView(entry, attendances, today, { markPast });
  const isToday = entry.date === today;
  const interactive = Boolean(onClick);
  const badge = dayNumber === undefined ? null : (
    <span className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${isToday ? "bg-blue-600 text-white" : "bg-white/90 text-slate-700"}`}>{dayNumber}</span>
  );
  const border = view.main.kind === "empty" ? "border-dashed border-slate-300" : "border-slate-200";
  const todayRing = isToday ? (compact ? "ring-2 ring-inset ring-blue-600" : "ring-2 ring-blue-600 ring-offset-1") : "";

  return (
    <button
      type="button"
      disabled={!interactive}
      onClick={onClick}
      title={view.title}
      aria-label={`${label}. ${view.title.replaceAll("\n", "; ")}`}
      className={`flex w-full flex-col overflow-hidden rounded-md border bg-white text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 enabled:cursor-pointer enabled:hover:brightness-95 disabled:cursor-default ${height} ${border} ${todayRing}`}
    >
      <MainBlock main={view.main} compact={compact} badge={badge} />
      <span className="flex min-h-0 flex-1 items-center gap-1 bg-slate-100 px-1.5">
        {view.tags.map((tag) => (
          <span key={tag.key} title={tag.title} aria-hidden="true" className={`shrink-0 rounded-[3px] ${STATUS_META[tag.key].box} ${compact ? "size-2.5" : "size-3.5"}`} />
        ))}
      </span>
    </button>
  );
}

function MainBlock({ main, compact, badge }: { main: DayMain; compact: boolean; badge: React.ReactNode }) {
  if (main.kind === "shift") {
    const single = main.shifts.length === 1;
    return (
      <span className="flex min-h-0 flex-[3] flex-col">
        {main.shifts.map((shift, index) => (
          <span key={shift.id} className="flex min-h-0 flex-1 flex-col justify-center gap-px px-1.5 leading-tight" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>
            <span className="flex items-center gap-1">
              {index === 0 && badge}
              <span className={`truncate font-bold ${compact ? "text-[10px]" : "text-[11px]"}`}>{shift.name}</span>
            </span>
            {(!compact || single) && <span className={`block truncate tabular-nums opacity-90 ${compact ? "text-[9px]" : "text-[10px]"}`}>{shift.startTime}–{shift.endTime}</span>}
          </span>
        ))}
      </span>
    );
  }

  if (main.kind === "missed") {
    return (
      <span className={`flex min-h-0 flex-[3] flex-col px-1 ${compact ? "" : "py-1"} ${STATUS_META.libur.soft}`}>
        {badge && <span className="self-start">{badge}</span>}
        <span className={`flex min-h-0 flex-1 items-center justify-center font-semibold ${compact ? "text-[10px]" : "text-[11px]"}`}>Terlewat</span>
      </span>
    );
  }

  if (main.kind === "status") {
    const meta = STATUS_META[main.status];
    const Icon = meta.icon;
    const background = shiftBackground(main.shifts.map((shift) => shift.color));
    return (
      <span className={`flex min-h-0 flex-[3] flex-col px-1 ${compact ? "" : "py-1"} ${background ? "" : meta.soft}`} style={background ? { background } : undefined}>
        {badge && <span className="self-start">{badge}</span>}
        <span className="flex min-h-0 flex-1 flex-col items-center justify-center gap-0.5">
          <span className={`inline-flex max-w-full items-center gap-1 rounded-full px-1.5 py-0.5 font-bold ${compact ? "text-[10px]" : "text-[11px]"} ${background ? "bg-white/95 text-slate-800 shadow-sm" : ""}`}>
            <Icon size={compact ? 11 : 13} strokeWidth={3} aria-hidden="true" className={`shrink-0 ${background ? meta.iconColor : ""}`} />
            <span className="truncate">{compact ? meta.short : main.label}</span>
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={`flex min-h-0 flex-[3] flex-col bg-slate-50 text-[10px] text-slate-400 ${compact ? "" : "px-1 py-1"}`}>
      {badge && <span className="self-start">{badge}</span>}
      <span className="flex min-h-0 flex-1 items-center justify-center">{compact ? "–" : "Belum diatur"}</span>
    </span>
  );
}