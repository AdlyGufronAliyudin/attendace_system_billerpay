import { LEGEND_ORDER, STATUS_META, StatusSwatch } from "@/features/schedules/components/day-status";

/** Legend ringkas: kotak warna kecil + arti warnanya (sama dengan yang dipakai di ringkasan detail pegawai). */
export function StatusLegend() {
  return (
    <ul aria-label="Keterangan warna" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
      {LEGEND_ORDER.map((key) => (
        <li key={key} className="inline-flex items-center gap-1.5">
          <StatusSwatch status={key} className="size-2.5" />
          {STATUS_META[key].label}
        </li>
      ))}
    </ul>
  );
}
