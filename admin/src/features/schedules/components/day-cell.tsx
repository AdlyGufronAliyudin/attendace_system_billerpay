"use client";

import type { AttendanceReportItem } from "@/features/reports/types";
import { CALENDAR_THEME } from "@/shared/components/calendar/calendar-theme";
import { DayTile } from "@/shared/components/calendar/day-tile";
import type { TileChip } from "@/shared/components/calendar/day-tile";
import { buildDayView, STATUS_META } from "@/features/schedules/components/day-status";
import type { DayMain } from "@/features/schedules/components/day-status";
import type { DayEntry } from "@/features/schedules/types";

function chipsOf(main: DayMain): TileChip[] {
  if (main.kind === "shift") {
    return main.shifts.map((shift) => ({ key: shift.id, label: shift.name, detail: `${shift.startTime}–${shift.endTime}`, color: shift.color }));
  }
  if (main.kind === "status") {
    const meta = STATUS_META[main.status];
    const color = main.status === "libur" ? CALENDAR_THEME.offColor : meta.color;
    return [{ key: main.status, label: main.label, detail: main.shifts.map((shift) => shift.name).join(", ") || undefined, color, icon: meta.icon }];
  }
  return [];
}

/** Sel kalender jadwal: kartu shift/izin/libur + kotak kecil validasi kehadiran di bawahnya. */
export function DayCell({
  entry,
  attendances,
  today,
  size,
  dayNumber,
  label,
  onClick,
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
  /** Menimpa tinggi bawaan tema. */
  heightClass?: string;
}) {
  if (!entry) {
    return <span aria-hidden="true" className={`block animate-pulse border border-dashed border-slate-200 bg-slate-50 ${CALENDAR_THEME.radius[size]} ${heightClass ?? CALENDAR_THEME.cellHeight[size]}`} />;
  }

  const view = buildDayView(entry, attendances, today);

  return (
    <DayTile
      day={dayNumber}
      size={size}
      heightClass={heightClass}
      chips={chipsOf(view.main)}
      emptyText={size === "sm" ? "–" : "Belum diatur"}
      today={entry.date === today}
      muted={entry.date < today}
      title={view.title}
      label={`${label}. ${view.title.replaceAll("\n", "; ")}`}
      onClick={onClick}
      footer={
        view.tags.length > 0 && (
          <span className="flex h-2.5 shrink-0 items-center gap-1 px-0.5">
            {view.tags.map((tag) => (
              <span key={tag.key} title={tag.title} aria-hidden="true" className={`size-2.5 shrink-0 rounded-[3px] ${STATUS_META[tag.key].box}`} />
            ))}
          </span>
        )
      }
    />
  );
}
