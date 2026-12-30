import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { CALENDAR_THEME, tintOf } from "@/shared/components/calendar/calendar-theme";
import { DayNumber } from "@/shared/components/calendar/calendar-grid";

export type TileChip = {
  key: string | number;
  label: string;
  /** Baris kedua, mis. jam shift. */
  detail?: string;
  color: string;
  icon?: LucideIcon;
};
export function ShiftChip({ chip }: { chip: TileChip }) {
  const Icon = chip.icon;
  return (
    <span
      className={`flex min-h-[34px] flex-col items-center justify-center text-center ${CALENDAR_THEME.chip.base}`}
      style={{
        backgroundColor: tintOf(chip.color),
      }}
    >
      <span className={`flex items-center justify-center gap-1 ${CALENDAR_THEME.chip.title}`}>
        {Icon && <Icon size={11} strokeWidth={3} aria-hidden="true" className="shrink-0" style={{ color: chip.color }} />}
        <span className="truncate">{chip.label}</span>
      </span>
      {chip.detail && (
        <span className={`block w-full truncate ${CALENDAR_THEME.chip.detail}`}>
          {chip.detail}
        </span>
      )}
    </span>
  );
}



/** Sel tanggal yang dipakai semua kalender. */
export function DayTile({
  day,
  size = "md",
  chips = [],
  emptyText,
  footer,
  today = false,
  muted = false,
  selected = false,
  outside = false,
  disabled = false,
  heightClass,
  title,
  label,
  onClick,
}: {
  /** Kosongkan bila nomor tanggal sudah ada di header kolom. */
  day?: number;
  size?: "md" | "sm";
  chips?: TileChip[];
  /** Ditampilkan saat tidak ada kartu. */
  emptyText?: string;
  /** Baris bawah, mis. kotak status kehadiran. */
  footer?: ReactNode;
  today?: boolean;
  /** Latar diredupkan (akhir pekan / sudah lewat); kartu shift tetap tampil. */
  muted?: boolean;
  selected?: boolean;
  /** Di luar masa berlaku. */
  outside?: boolean;
  disabled?: boolean;
  heightClass?: string;
  title?: string;
  label?: string;
  onClick?: () => void;
}) {
  const { surface, radius, cellHeight } = CALENDAR_THEME;
  const tone = outside ? surface.outside : muted ? surface.weekendOrPast : chips.length === 0 ? surface.empty : surface.normal;
  const ring = selected ? CALENDAR_THEME.selected : today ? CALENDAR_THEME.today : "";
  const className = `flex w-full min-w-0 flex-col gap-0.5 overflow-hidden border p-1 text-left ${radius[size]} ${heightClass ?? cellHeight[size]} ${tone} ${ring}`;

  const content = (
    <>
      {day !== undefined && (outside ? <span className="px-0.5 text-micro text-slate-400">{day}</span> : <DayNumber day={day} today={today} />)}
      <span className="flex min-h-0 flex-1 flex-col justify-center gap-0.5 overflow-hidden">
        {chips.map((chip) => <ShiftChip key={chip.key} chip={chip} />)}
        {chips.length === 0 && !outside && emptyText && <span className="text-center text-micro text-slate-400">{emptyText}</span>}
      </span>
      {footer}
    </>
  );

  if (!onClick) return <div title={title} aria-label={label} className={className}>{content}</div>;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={label}
      aria-pressed={selected || undefined}
      className={`${className} cursor-pointer transition hover:border-brand-400 hover:brightness-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:cursor-not-allowed disabled:opacity-60`}
    >
      {content}
    </button>
  );
}
