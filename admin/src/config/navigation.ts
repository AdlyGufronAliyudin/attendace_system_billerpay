import {
  LayoutDashboard,
  Users,
  ChartNoAxesColumn,
  CalendarClock,
  ArrowLeftRight,
  FileCheck,
  CalendarCheck,
  CalendarRange,
  ClipboardList,
  Trophy,
  ScrollText,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavigationItemConfig {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface NavigationGroupConfig {
  label?: string;
  collapsible?: boolean;
  items: NavigationItemConfig[];
}

export const navigationGroups: NavigationGroupConfig[] = [
  {
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Data Master",
    collapsible: true,
    items: [{ label: "Data Pegawai", href: "/employees", icon: Users }],
  },
  {
    label: "Shift & Jadwal",
    collapsible: true,
    items: [
      { label: "Shift & Jadwal", href: "/shift_schedule", icon: CalendarClock },
      { label: "Kalender Jadwal", href: "/schedule_overview", icon: CalendarRange },
      { label: "Tukar Jadwal", href: "/schedule_swap", icon: ArrowLeftRight },
      { label: "Izin Pegawai", href: "/leave-requests", icon: FileCheck },
    ],
  },
  {
    label: "Laporan (devlopmenet)",
    collapsible: true,
    items: [
      { label: "Ringkasan", href: "/reports", icon: ChartNoAxesColumn },
      { label: "Kehadiran", href: "/attendance", icon: CalendarCheck },
      { label: "Riwayat Izin & Sakit", href: "/leave-history", icon: ClipboardList },
      { label: "Leaderboard Pegawai", href: "/scores", icon: Trophy },
      { label: "Aktivitas & Audit Log", href: "/audit-logs", icon: ScrollText },
    ],
  },
];
