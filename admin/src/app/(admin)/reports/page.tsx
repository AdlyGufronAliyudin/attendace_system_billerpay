"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, CalendarDays, Clock3, FileCheck, RefreshCw, Repeat2, Star, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID, formatDateTimeID } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Toolbar } from "@/components/ui/toolbar";
import { FilterPopover, fieldLabelClass, selectClass } from "@/components/reports/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/components/reports/period-filter";
import { useJabatanOptions } from "@/components/reports/use-jabatan-options";
import { describeAudit, roleLabel, roleVariant } from "@/components/reports/types";
import type { SummaryResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

const cardClass = "rounded-xl border border-slate-200 bg-white p-4";

function StatCard({ label, value, note, icon: Icon, loading }: { label: string; value: string | number; note: string; icon: LucideIcon; loading: boolean }) {
  return (
    <div className={cardClass}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><Icon size={16} /></span>
      </div>
      {loading ? <Skeleton className="mt-2 h-7 w-20" /> : <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-800">{value}</p>}
      {loading ? <Skeleton className="mt-2 h-3 w-32" /> : <p className="mt-1 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

function SectionHeader({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
      {href && <Link href={href} className="text-xs font-medium text-blue-600 hover:underline">{linkLabel}</Link>}
    </div>
  );
}

function TrendChart({ trend }: { trend: SummaryResponse["trend"] }) {
  const max = Math.max(1, ...trend.map((day) => day.onTime + day.late + day.leave));
  const labelStep = Math.ceil(trend.length / 16);

  return (
    <div className="overflow-x-auto [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
      <div className="flex h-40 items-end gap-1" style={{ minWidth: `${trend.length * 16}px` }}>
        {trend.map((day, index) => {
          const total = day.onTime + day.late + day.leave;
          return (
            <div key={day.date} className="flex h-full min-w-[12px] flex-1 flex-col" title={`${formatDateID(day.date)} · Tepat waktu ${day.onTime} · Terlambat ${day.late} · Izin ${day.leave}`}>
              <div className="flex min-h-0 flex-1 flex-col justify-end">
                <div className="flex flex-col justify-end overflow-hidden rounded-t" style={{ height: `${(total / max) * 100}%` }}>
                  <span className="bg-amber-400" style={{ flexGrow: day.leave }} />
                  <span className="bg-red-500" style={{ flexGrow: day.late }} />
                  <span className="bg-emerald-500" style={{ flexGrow: day.onTime }} />
                </div>
              </div>
              <span className="mt-1 h-3 text-center text-[9px] tabular-nums text-slate-400">{index % labelStep === 0 ? Number(day.date.slice(8)) : ""}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function ReportsSummaryPage() {
  const { toast } = useToast();
  const jabatanOptions = useJabatanOptions();
  const [range, setRange] = useState(currentMonthRange);
  const [jabatanId, setJabatanId] = useState("");
  const [data, setData] = useState<SummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ startDate: range.startDate, endDate: range.endDate });
    if (jabatanId) params.set("jabatanId", jabatanId);
    try {
      const response = await apiFetch(`/reports/summary?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      setData((await response.json()) as SummaryResponse);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat ringkasan", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [range, jabatanId, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const attendance = data?.attendance;
  const leave = data?.leave;
  const lateRate = attendance && attendance.total > 0 ? Math.round((attendance.late / attendance.total) * 100) : 0;

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<PeriodFilter value={range} onChange={setRange} />}
          right={
            <>
              <FilterPopover title="Filter Ringkasan" active={Boolean(jabatanId)} onReset={() => setJabatanId("")}>
                <div>
                  <label className={fieldLabelClass}>Jabatan</label>
                  <select value={jabatanId} onChange={(event) => setJabatanId(event.target.value)} aria-label="Filter jabatan" className={selectClass}>
                    <option value="">Semua jabatan</option>
                    {jabatanOptions.map((jabatan) => <option key={jabatan.id} value={String(jabatan.id)}>{jabatan.name}</option>)}
                  </select>
                </div>
              </FilterPopover>
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard loading={loading} icon={Users} label="Pegawai Aktif" value={data?.employees.total ?? 0} note="Pegawai dengan akun aktif" />
          <StatCard loading={loading} icon={CalendarCheck} label="Total Kehadiran" value={attendance?.total ?? 0} note={`${attendance?.onTime ?? 0} tepat waktu · ${attendance?.late ?? 0} terlambat`} />
          <StatCard loading={loading} icon={Clock3} label="Keterlambatan" value={`${lateRate}%`} note={`${attendance?.lateMinutes ?? 0} menit total keterlambatan`} />
          <StatCard loading={loading} icon={FileCheck} label="Izin & Sakit" value={leave?.total ?? 0} note={`${leave?.pending ?? 0} menunggu · ${leave?.approvedDays ?? 0} hari disetujui`} />
          <StatCard loading={loading} icon={Repeat2} label="Lembur & Tukar Jadwal" value={(data?.overtime.total ?? 0) + (data?.swaps.total ?? 0)} note={`${data?.overtime.total ?? 0} lembur · ${data?.swaps.total ?? 0} tukar jadwal`} />
          <StatCard loading={loading} icon={Star} label="Rata-rata Skor" value={attendance?.averageScore ?? 0} note={`${attendance?.totalScore ?? 0} total skor terkumpul`} />
        </div>

        <div className={cardClass}>
          <SectionHeader title="Tren Kehadiran Harian" href="/attendance-calendar" linkLabel="Buka kalender kehadiran" />
          {loading || !data ? <Skeleton className="h-40 w-full" /> : <TrendChart trend={data.trend} />}
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-500" />Tepat waktu</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-red-500" />Terlambat</span>
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-amber-400" />Izin / Sakit</span>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className={cardClass}>
            <SectionHeader title="Rincian Izin & Sakit" href="/leave-history" linkLabel="Lihat riwayat" />
            {loading || !leave ? <Skeleton className="h-28 w-full" /> : (
              <dl className="space-y-2 text-sm">
                {[
                  { label: "Sakit", value: leave.sakit },
                  { label: "Izin", value: leave.izin },
                  { label: "Lainnya", value: leave.lainnya },
                  { label: "Disetujui", value: leave.approved },
                  { label: "Ditolak", value: leave.rejected },
                  { label: "Menunggu persetujuan", value: leave.pending },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 last:pb-0">
                    <dt className="text-slate-500">{row.label}</dt>
                    <dd className="font-semibold tabular-nums text-slate-800">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className={cardClass}>
            <SectionHeader title="Peringkat Teratas" href="/scores" linkLabel="Lihat leaderboard" />
            {loading || !data ? <Skeleton className="h-28 w-full" /> : data.topScorers.filter((item) => item.attendanceCount > 0).length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada skor pada periode ini.</p>
            ) : (
              <ol className="space-y-2">
                {data.topScorers.filter((item) => item.attendanceCount > 0).map((item) => (
                  <li key={item.user.id} className="flex items-center gap-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-700">{item.rank}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-700">{item.user.nama}</p>
                      <p className="truncate text-xs text-slate-500">{item.user.jabatan?.name ?? item.user.employeeCode}</p>
                    </div>
                    <span className="text-sm font-semibold tabular-nums text-slate-800">{item.totalScore}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <div className={cardClass}>
            <SectionHeader title="Aktivitas Terbaru" href="/audit-logs" linkLabel="Lihat audit log" />
            {loading || !data ? <Skeleton className="h-28 w-full" /> : data.recentActivities.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">Belum ada aktivitas tercatat.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.recentActivities.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 truncate text-sm font-medium text-slate-700">{item.actorName}</p>
                      <Badge variant={roleVariant[item.actorRole]}>{roleLabel[item.actorRole]}</Badge>
                    </div>
                    <p className="truncate text-xs text-slate-500">{describeAudit(item)} · {formatDateTimeID(item.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 pb-1 text-xs text-slate-400">
          <CalendarDays size={14} />
          <span>Periode {formatDateID(range.startDate)} - {formatDateID(range.endDate)}</span>
        </div>
      </div>
    </section>
  );
}
