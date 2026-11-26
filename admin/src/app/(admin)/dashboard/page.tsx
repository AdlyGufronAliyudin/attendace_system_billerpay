import { CalendarCheck, Users, Clock3, TrendingUp } from "lucide-react";

const cards = [
  { label: "Total Pegawai", value: "—", icon: Users, note: "Data akan dihubungkan pada modul pegawai" },
  { label: "Kehadiran Hari Ini", value: "—", icon: CalendarCheck, note: "Data akan dihubungkan pada modul kehadiran" },
  { label: "Terlambat", value: "—", icon: Clock3, note: "Menunggu integrasi data absensi" },
  { label: "Ringkasan", value: "—", icon: TrendingUp, note: "Statistik akan ditambahkan kemudian" },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">

      <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-5">
        <h3 className="text-sm font-semibold text-slate-800">Dashboard siap dikembangkan</h3>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">home dashboard akan di kembangkan setelah semua modul selesai dikembangkan, agar data analasitik dapat ditampilkan secara real-time.</p>
      </section>
    </div>
  );
}
