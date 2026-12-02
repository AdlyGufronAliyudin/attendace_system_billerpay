"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Trophy } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { FilterPopover, fieldLabelClass, selectClass } from "@/components/reports/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/components/reports/period-filter";
import { SearchInput } from "@/components/reports/search-input";
import { useDebouncedValue } from "@/components/reports/use-debounced-search";
import { useJabatanOptions } from "@/components/reports/use-jabatan-options";
import type { LeaderboardItem, LeaderboardResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

const podiumTone: Record<number, string> = {
  1: "border-amber-200 bg-amber-50 text-amber-700",
  2: "border-slate-200 bg-slate-50 text-slate-600",
  3: "border-orange-200 bg-orange-50 text-orange-700",
};

function RankBadge({ rank }: { rank: number }) {
  const tone = podiumTone[rank] ?? "border-transparent bg-transparent text-slate-500";
  return <span className={`inline-flex size-7 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${tone}`}>{rank}</span>;
}

export default function LeaderboardPage() {
  const { toast } = useToast();
  const jabatanOptions = useJabatanOptions();
  const [items, setItems] = useState<LeaderboardItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [range, setRange] = useState(currentMonthRange);
  const [search, setSearch] = useState("");
  const [jabatanId, setJabatanId] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const debouncedSearch = useDebouncedValue(search, () => setPage(1));

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit), startDate: range.startDate, endDate: range.endDate });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (jabatanId) params.set("jabatanId", jabatanId);
    try {
      const response = await apiFetch(`/reports/leaderboard?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as LeaderboardResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat leaderboard", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, range, debouncedSearch, jabatanId, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const podium = !loading && meta.page === 1 ? items.filter((item) => item.attendanceCount > 0).slice(0, 3) : [];

  const columns: DataTableColumn<LeaderboardItem>[] = [
    { key: "rank", header: "Peringkat", className: "w-[10%]", render: (row) => <RankBadge rank={row.rank} /> },
    { key: "user", header: "Pegawai", className: "w-[28%]", render: (row) => <div><p className="font-medium text-slate-700">{row.user.nama}</p><p className="text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "attendance", header: "Kehadiran", className: "w-[13%] text-right", render: (row) => <span className="tabular-nums text-slate-600">{row.attendanceCount}</span> },
    { key: "onTime", header: "Tepat Waktu", className: "w-[13%] text-right", render: (row) => <span className="tabular-nums text-emerald-700">{row.onTimeCount}</span> },
    { key: "late", header: "Terlambat", className: "w-[12%] text-right", render: (row) => <span className="tabular-nums text-red-600">{row.lateCount}</span> },
    { key: "average", header: "Rata-rata", className: "w-[11%] text-right", render: (row) => <span className="tabular-nums text-slate-600">{row.averageScore}</span> },
    { key: "score", header: "Total Skor", className: "w-[13%] text-right", render: (row) => <span className="font-semibold tabular-nums text-slate-800">{row.totalScore}</span> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<PeriodFilter value={range} onChange={(value) => { setRange(value); setPage(1); }} />}
          right={
            <>
              <FilterPopover title="Filter Leaderboard" active={Boolean(jabatanId)} onReset={() => { setJabatanId(""); setPage(1); }}>
                <div>
                  <label className={fieldLabelClass}>Jabatan</label>
                  <select value={jabatanId} onChange={(event) => { setJabatanId(event.target.value); setPage(1); }} aria-label="Filter jabatan" className={selectClass}>
                    <option value="">Semua jabatan</option>
                    {jabatanOptions.map((jabatan) => <option key={jabatan.id} value={String(jabatan.id)}>{jabatan.name}</option>)}
                  </select>
                </div>
              </FilterPopover>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari pegawai..." />
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>

      {podium.length > 0 && (
        <div className="grid shrink-0 gap-3 sm:grid-cols-3">
          {podium.map((item) => (
            <div key={item.user.id} className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${podiumTone[item.rank] ?? "border-slate-200 bg-white"}`}>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/80"><Trophy size={20} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide">Peringkat {item.rank}</p>
                <p className="truncate text-sm font-semibold text-slate-800">{item.user.nama}</p>
                <p className="truncate text-xs text-slate-500">{item.user.jabatan?.name ?? item.user.employeeCode}</p>
              </div>
              <p className="text-xl font-bold tabular-nums text-slate-800">{item.totalScore}</p>
            </div>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.user.id} loading={loading} loadingMessage="Memuat leaderboard..." emptyMessage="Belum ada data pegawai untuk diperingkat." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="pegawai" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>
    </section>
  );
}
