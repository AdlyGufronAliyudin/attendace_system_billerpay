"use client";

import { Trophy } from "lucide-react";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { FilterPopover, fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/shared/components/ui/period-filter";
import { SearchInput } from "@/shared/components/ui/search-input";
import { useJabatanOptions } from "@/features/reports/hooks/use-jabatan-options";
import type { LeaderboardItem } from "@/features/reports/types";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { EmployeeCell } from "@/shared/components/ui/employee-cell";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { reportsApi } from "@/features/reports/api/reports-api";

const podiumTone: Record<number, string> = {
  1: "border-amber-200 bg-amber-50 text-amber-700",
  2: "border-slate-200 bg-slate-50 text-slate-600",
  3: "border-orange-200 bg-orange-50 text-orange-700",
};

function RankBadge({ rank }: { rank: number }) {
  const tone = podiumTone[rank] ?? "border-transparent bg-transparent text-slate-500";
  return <span className={`inline-flex size-7 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${tone}`}>{rank}</span>;
}

export function LeaderboardView() {
  const jabatanOptions = useJabatanOptions();
  const list = usePaginatedList(reportsApi.leaderboard, () => ({ ...currentMonthRange(), jabatanId: "" }), "Gagal memuat leaderboard");
  const podium = !list.loading && list.meta.page === 1 ? list.items.filter((item) => item.attendanceCount > 0).slice(0, 3) : [];

  const columns: DataTableColumn<LeaderboardItem>[] = [
    { key: "rank", header: "Peringkat", className: "w-[10%]", render: (row) => <RankBadge rank={row.rank} /> },
    { key: "user", header: "Pegawai", className: "w-[28%]", render: (row) => <EmployeeCell user={row.user} /> },
    { key: "attendance", header: "Kehadiran", className: "w-[13%] text-right", render: (row) => <span className="tabular-nums text-slate-600">{row.attendanceCount}</span> },
    { key: "onTime", header: "Tepat Waktu", className: "w-[13%] text-right", render: (row) => <span className="tabular-nums text-emerald-700">{row.onTimeCount}</span> },
    { key: "late", header: "Terlambat", className: "w-[12%] text-right", render: (row) => <span className="tabular-nums text-red-600">{row.lateCount}</span> },
    { key: "average", header: "Rata-rata", className: "w-[11%] text-right", render: (row) => <span className="tabular-nums text-slate-600">{row.averageScore}</span> },
    { key: "score", header: "Total Skor", className: "w-[13%] text-right", render: (row) => <span className="font-semibold tabular-nums text-slate-800">{row.totalScore}</span> },
  ];

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.user.id}
      itemLabel="pegawai"
      loadingMessage="Memuat leaderboard..."
      emptyMessage="Belum ada data pegawai untuk diperingkat."
      toolbarLeft={<PeriodFilter value={list.filters} onChange={({ startDate, endDate }) => list.updateFilters({ startDate, endDate })} />}
      toolbarRight={
            <>
              <FilterPopover title="Filter Leaderboard" active={Boolean(list.filters.jabatanId)} onReset={() => list.updateFilters({ jabatanId: "" })}>
                <div>
                  <label className={fieldLabelClass}>Jabatan</label>
                  <select value={list.filters.jabatanId} onChange={(event) => list.updateFilters({ jabatanId: event.target.value })} aria-label="Filter jabatan" className={selectClass}>
                    <option value="">Semua jabatan</option>
                    {jabatanOptions.map((jabatan) => <option key={jabatan.id} value={String(jabatan.id)}>{jabatan.name}</option>)}
                  </select>
                </div>
              </FilterPopover>
              <SearchInput value={list.search} onChange={list.setSearch} placeholder="Cari pegawai..." />
              <RefreshButton loading={list.loading} onClick={list.reload} />
            </>
          }
      banner={
        podium.length > 0 && (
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
      )
      }
    />
  );
}
