"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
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
import { attendanceStatusLabel, attendanceStatusVariant, formatTimeID } from "@/components/reports/types";
import type { AttendanceReportItem, AttendanceReportResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

export default function AttendanceReportPage() {
  const { toast } = useToast();
  const jabatanOptions = useJabatanOptions();
  const [items, setItems] = useState<AttendanceReportItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [range, setRange] = useState(currentMonthRange);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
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
    if (status) params.set("status", status);
    if (jabatanId) params.set("jabatanId", jabatanId);
    try {
      const response = await apiFetch(`/reports/attendance?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as AttendanceReportResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat data kehadiran", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, range, debouncedSearch, status, jabatanId, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<AttendanceReportItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <div><p className="font-medium text-slate-700">{row.user.nama}</p><p className="text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "date", header: "Tanggal", className: "w-[13%]", render: (row) => <span className="text-slate-600">{formatDateID(row.date)}</span> },
    { key: "shift", header: "Jadwal", className: "w-[18%]", render: (row) => <div className="flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.shift.color }} /><div className="min-w-0"><p className="truncate font-medium text-slate-700">{row.shift.name}</p><p className="text-xs tabular-nums text-slate-500">{row.shift.startTime}–{row.shift.endTime}</p></div></div> },
    { key: "in", header: "Masuk", className: "w-[9%]", render: (row) => <span className="tabular-nums text-slate-600">{formatTimeID(row.checkInAt)}</span> },
    { key: "out", header: "Pulang", className: "w-[9%]", render: (row) => <span className="tabular-nums text-slate-600">{row.checkOutAt ? formatTimeID(row.checkOutAt) : "-"}</span> },
    { key: "status", header: "Status", className: "w-[14%]", render: (row) => <div><Badge variant={attendanceStatusVariant[row.status]}>{attendanceStatusLabel[row.status]}</Badge>{row.status === "LATE" && <p className="mt-0.5 text-[11px] text-slate-500">{row.lateMinutes} menit</p>}</div> },
    { key: "score", header: "Skor", className: "w-[10%] text-right", render: (row) => <span className="font-semibold tabular-nums text-slate-700">{row.score}</span> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<PeriodFilter value={range} onChange={(value) => { setRange(value); setPage(1); }} />}
          right={
            <>
              <FilterPopover title="Filter Kehadiran" active={Boolean(status || jabatanId)} onReset={() => { setStatus(""); setJabatanId(""); setPage(1); }}>
                <div>
                  <label className={fieldLabelClass}>Status</label>
                  <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status" className={selectClass}>
                    <option value="">Semua status</option>
                    <option value="ON_TIME">Tepat Waktu</option>
                    <option value="LATE">Terlambat</option>
                  </select>
                </div>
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
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat data kehadiran..." emptyMessage="Data kehadiran tidak ditemukan pada periode ini." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="kehadiran" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>
    </section>
  );
}
