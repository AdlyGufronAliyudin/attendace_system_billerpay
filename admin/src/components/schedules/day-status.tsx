import { AlarmClock, CalendarOff, Check, FileCheck2, Hourglass, LogOut, Palmtree, Thermometer, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AttendanceReportItem } from "@/components/reports/types";
import { shiftMinutes } from "./month-grid";
import type { DayEntry, ShiftBrief } from "./types";

/**
 * Sumber tunggal untuk status harian kalender jadwal.
 * Dipakai oleh tabel bulanan (index), kalender detail pegawai, dan ringkasan/legend,
 * sehingga warna, label, dan hitungannya selalu konsisten.
 */

export type StatusKey = "hadir" | "terlambat" | "alpa" | "izin" | "sakit" | "cuti" | "libur" | "lembur" | "tanpa-checkout";

export type StatusMeta = {
  label: string;
  /** Label pendek untuk sel sempit (tabel bulanan). */
  short: string;
  /** Teks pada legend/ringkasan (lebih deskriptif dari label singkat di sel). */
  legend: string;
  icon: LucideIcon;
  /** Kotak warna kecil (tag) dan swatch legend. */
  box: string;
  /** Latar lembut + teks untuk blok status tanpa warna shift (izin, sakit, cuti, libur). */
  soft: string;
  /** Warna ikon ketika berada di dalam pill putih di atas warna shift. */
  iconColor: string;
};

export const STATUS_META: Record<StatusKey, StatusMeta> = {
  hadir: { short: "Hadir", label: "Hadir", legend: "Hadir (tepat waktu)", icon: Check, box: "bg-emerald-500", soft: "bg-emerald-100 text-emerald-800", iconColor: "text-emerald-600" },
  terlambat: { short: "Telat", label: "Terlambat", legend: "Terlambat", icon: AlarmClock, box: "bg-orange-500", soft: "bg-orange-100 text-orange-800", iconColor: "text-orange-600" },
  alpa: { short: "Alpa", label: "Alpa", legend: "Alpa (tidak hadir)", icon: X, box: "bg-red-600", soft: "bg-red-100 text-red-800", iconColor: "text-red-600" },
  izin: { short: "Izin", label: "Izin", legend: "Izin", icon: FileCheck2, box: "bg-amber-400", soft: "bg-amber-100 text-amber-800", iconColor: "text-amber-600" },
  sakit: { short: "Sakit", label: "Sakit", legend: "Sakit", icon: Thermometer, box: "bg-pink-500", soft: "bg-pink-100 text-pink-800", iconColor: "text-pink-600" },
  cuti: { short: "Cuti", label: "Cuti", legend: "Cuti", icon: Palmtree, box: "bg-blue-500", soft: "bg-blue-100 text-blue-800", iconColor: "text-blue-600" },
  libur: { short: "Libur", label: "Libur", legend: "Libur", icon: CalendarOff, box: "bg-slate-400", soft: "bg-slate-200 text-slate-600", iconColor: "text-slate-500" },
  lembur: { short: "Lembur", label: "Lembur", legend: "Lembur", icon: Hourglass, box: "bg-violet-500", soft: "bg-violet-100 text-violet-800", iconColor: "text-violet-600" },
  "tanpa-checkout": { short: "Tanpa check-out", label: "Tanpa check-out", legend: "Tanpa check-out", icon: LogOut, box: "bg-cyan-600", soft: "bg-cyan-100 text-cyan-800", iconColor: "text-cyan-700" },
};

/** Urutan tampil di legend dan ringkasan. */
export const LEGEND_ORDER: StatusKey[] = ["hadir", "terlambat", "alpa", "izin", "sakit", "cuti", "libur", "lembur", "tanpa-checkout"];

/** LAINNYA pada data cuti ditampilkan sebagai "Cuti" (sebelumnya index menampilkan "Izin"). */
export const LEAVE_LABEL = { SAKIT: "Sakit", IZIN: "Izin", LAINNYA: "Cuti" } as const;
const LEAVE_STATUS = { SAKIT: "sakit", IZIN: "izin", LAINNYA: "cuti" } as const satisfies Record<keyof typeof LEAVE_LABEL, StatusKey>;

export function StatusSwatch({ status, className = "size-3" }: { status: StatusKey; className?: string }) {
  return <span aria-hidden="true" className={`inline-block shrink-0 rounded-[3px] ${STATUS_META[status].box} ${className}`} />;
}

const pad = (value: number) => String(value).padStart(2, "0");

function clock(value: string) {
  const date = new Date(value);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function minutesText(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest}m`;
  return rest === 0 ? `${hours}j` : `${hours}j${rest}m`;
}

export function overtimeMinutes(entry: DayEntry) {
  return entry.overtimes.reduce((sum, item) => sum + shiftMinutes(item.startTime, item.endTime), 0);
}

export function isWorkDay(entry: DayEntry) {
  return !entry.leave && !entry.isDayOff && entry.shifts.length > 0;
}

export type DayTag = { key: StatusKey; label: string; title: string };

export type DayMain =
  | { kind: "shift"; shifts: ShiftBrief[] }
  | { kind: "status"; status: StatusKey; label: string; sub?: string; shifts: ShiftBrief[] }
  | { kind: "empty" };

export type DayView = {
  /** Isi blok utama sel (±75% tinggi): jadwal shift, atau status kehadiran untuk tanggal yang sudah lewat. */
  main: DayMain;
  /** Kotak warna kecil di strip netral (±25% tinggi). */
  tags: DayTag[];
  /** Teks tooltip / label aksesibilitas. */
  title: string;
};

/**
 * @param attendances absensi hari tsb; `null` berarti data absensi belum/ gagal dimuat,
 *   sehingga tanggal lampau tidak boleh dilabeli "Alpa" secara keliru.
 */
export function buildDayView(
  entry: DayEntry,
  attendances: AttendanceReportItem[] | null,
  today: string,
  /** pastStatus=false: tanggal lampau tetap menampilkan nama shift di blok utama (tanpa ✓/✕); validasi tetap ada di kotak kecil. */
  options: { pastStatus?: boolean } = {},
): DayView {
  const pastStatus = options.pastStatus ?? true;
  const past = entry.date < today;
  const known = attendances !== null;
  const items = attendances ?? [];
  const hasShifts = !entry.isDayOff && entry.shifts.length > 0;
  const tags: DayTag[] = [];

  if (entry.leave) {
    const key = LEAVE_STATUS[entry.leave.type];
    tags.push({ key, label: STATUS_META[key].label, title: `${STATUS_META[key].label} (disetujui)` });
  } else if (entry.isDayOff) {
    tags.push({ key: "libur", label: STATUS_META.libur.label, title: "Hari libur" });
  }

  const late = items.filter((item) => item.status === "LATE");
  const lateTotal = late.reduce((sum, item) => sum + item.lateMinutes, 0);
  const firstCheckIn = items.map((item) => item.checkInAt).sort()[0];

  if (items.length > 0) {
    if (late.length > 0) {
      tags.push({ key: "terlambat", label: STATUS_META.terlambat.label, title: late.map((item) => `${item.shift.name}: terlambat ${item.lateMinutes} menit`).join("\n") });
    } else {
      tags.push({ key: "hadir", label: STATUS_META.hadir.label, title: items.map((item) => `${item.shift.name}: masuk ${clock(item.checkInAt)}`).join("\n") });
    }
    if (past && items.some((item) => !item.checkOutAt)) {
      tags.push({ key: "tanpa-checkout", label: STATUS_META["tanpa-checkout"].label, title: "Tidak ada catatan check-out" });
    }
  } else if (known && past && isWorkDay(entry)) {
    tags.push({ key: "alpa", label: STATUS_META.alpa.label, title: "Terjadwal kerja tetapi tidak ada absensi" });
  }

  const overtime = overtimeMinutes(entry);
  if (overtime > 0) {
    tags.push({ key: "lembur", label: STATUS_META.lembur.label, title: `Lembur ${entry.overtimes.map((item) => `${item.startTime}–${item.endTime}`).join(", ")}` });
  }

  let main: DayMain;
  if (entry.leave) {
    const key = LEAVE_STATUS[entry.leave.type];
    main = { kind: "status", status: key, label: STATUS_META[key].label, shifts: [] };
  } else if (entry.isDayOff) {
    main = { kind: "status", status: "libur", label: STATUS_META.libur.label, shifts: [] };
  } else if (pastStatus && hasShifts && past && items.length > 0) {
    main = late.length > 0
      ? { kind: "status", status: "terlambat", label: STATUS_META.terlambat.label, sub: `+${minutesText(lateTotal)}`, shifts: entry.shifts }
      : { kind: "status", status: "hadir", label: STATUS_META.hadir.label, sub: clock(firstCheckIn), shifts: entry.shifts };
  } else if (pastStatus && hasShifts && past && known) {
    main = { kind: "status", status: "alpa", label: STATUS_META.alpa.label, shifts: entry.shifts };
  } else if (hasShifts) {
    main = { kind: "shift", shifts: entry.shifts };
  } else {
    main = { kind: "empty" };
  }

  const scheduleLine = hasShifts
    ? entry.shifts.map((shift) => `${shift.name} ${shift.startTime}–${shift.endTime}`).join(", ")
    : entry.leave || entry.isDayOff ? "" : "Belum ada jadwal";
  const title = [scheduleLine, ...tags.map((tag) => tag.title)].filter(Boolean).join("\n");

  return { main, tags, title };
}