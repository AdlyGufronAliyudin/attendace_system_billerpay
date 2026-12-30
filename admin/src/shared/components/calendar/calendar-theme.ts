/**
 * SATU-SATUNYA tempat mengubah tampilan kalender (ukuran sel, warna latar, kekuatan warna shift, teks).
 * Berlaku untuk: preview template, detail template, Kalender Jadwal, detail pegawai, dan penugasan manual.
 */
export const CALENDAR_THEME = {
  /** Persentase warna shift yang dicampur ke putih sebagai latar kartu (0–100). */
  tint: 16,
  /** Tebal garis warna di sisi kiri kartu (px). */
  accentWidth: 3,
  /** Warna kartu "Libur". */
  offColor: "#64748B",
  cellHeight: { md: "min-h-[92px]", sm: "h-16" },
  radius: { md: "rounded-lg", sm: "rounded-md" },
  surface: {
    normal: "border-slate-200 bg-white",
    weekendOrPast: "border-slate-200 bg-slate-50",
    empty: "border-dashed border-slate-300 bg-white",
    outside: "border-dashed border-slate-200 bg-transparent",
  },
  today: "ring-2 ring-inset ring-brand-600",
  selected: "ring-2 ring-brand-600 ring-offset-1",
  chip: {
    base: "block w-full min-w-0 rounded-[5px] px-1.5 py-0.5 leading-tight",
    title: "text-micro font-bold text-slate-800",
    detail: "text-micro tabular-nums text-slate-600",
  },
} as const;

export function tintOf(color: string) {
  return `color-mix(in srgb, ${color} ${CALENDAR_THEME.tint}%, white)`;
}
