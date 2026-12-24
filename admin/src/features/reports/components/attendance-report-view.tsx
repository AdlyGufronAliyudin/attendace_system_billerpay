"use client";

import { formatDateID } from "@/shared/lib/dates";
import { Badge } from "@/shared/components/ui/badge";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { FilterPopover, fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/shared/components/ui/period-filter";
import { SearchInput } from "@/shared/components/ui/search-input";
import { useJabatanOptions } from "@/features/reports/hooks/use-jabatan-options";
import { attendanceStatusLabel, attendanceStatusVariant, formatTimeID } from "@/features/reports/types";
import type { AttendanceReportItem } from "@/features/reports/types";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { EmployeeCell } from "@/shared/components/ui/employee-cell";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { reportsApi } from "@/features/reports/api/reports-api";

export function AttendanceReportView() {
  const jabatanOptions = useJabatanOptions();
  const list = usePaginatedList(reportsApi.attendance, () => ({ ...currentMonthRange(), status: "", jabatanId: "" }), "Gagal memuat data kehadiran");

  const columns: DataTableColumn<AttendanceReportItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => list.offset + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <EmployeeCell user={row.user} /> },
    { key: "date", header: "Tanggal", className: "w-[13%]", render: (row) => <span className="text-slate-600">{formatDateID(row.date)}</span> },
    { key: "shift", header: "Jadwal", className: "w-[18%]", render: (row) => <div className="flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.shift.color }} /><div className="min-w-0"><p className="truncate font-medium text-slate-700">{row.shift.name}</p><p className="text-xs tabular-nums text-slate-500">{row.shift.startTime}–{row.shift.endTime}</p></div></div> },
    { key: "in", header: "Masuk", className: "w-[9%]", render: (row) => <span className="tabular-nums text-slate-600">{formatTimeID(row.checkInAt)}</span> },
    { key: "out", header: "Pulang", className: "w-[9%]", render: (row) => <span className="tabular-nums text-slate-600">{row.checkOutAt ? formatTimeID(row.checkOutAt) : "-"}</span> },
    { key: "status", header: "Status", className: "w-[14%]", render: (row) => <div><Badge variant={attendanceStatusVariant[row.status]}>{attendanceStatusLabel[row.status]}</Badge>{row.status === "LATE" && <p className="mt-0.5 text-[11px] text-slate-500">{row.lateMinutes} menit</p>}</div> },
    { key: "score", header: "Skor", className: "w-[10%] text-right", render: (row) => <span className="font-semibold tabular-nums text-slate-700">{row.score}</span> },
  ];

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="kehadiran"
      loadingMessage="Memuat data kehadiran..."
      emptyMessage="Data kehadiran tidak ditemukan pada periode ini."
      toolbarLeft={<PeriodFilter value={list.filters} onChange={({ startDate, endDate }) => list.updateFilters({ startDate, endDate })} />}
      toolbarRight={
            <>
              <FilterPopover title="Filter Kehadiran" active={Boolean(list.filters.status || list.filters.jabatanId)} onReset={() => list.updateFilters({ status: "", jabatanId: "" })}>
                <div>
                  <label className={fieldLabelClass}>Status</label>
                  <select value={list.filters.status} onChange={(event) => list.updateFilters({ status: event.target.value })} aria-label="Filter status" className={selectClass}>
                    <option value="">Semua status</option>
                    <option value="ON_TIME">Tepat Waktu</option>
                    <option value="LATE">Terlambat</option>
                  </select>
                </div>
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
    />
  );
}
