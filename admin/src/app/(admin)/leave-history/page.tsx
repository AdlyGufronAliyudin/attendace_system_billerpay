"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateRangeID, formatDateTimeID } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { LeaveDetailModal } from "@/components/leave/leave-detail-modal";
import { leaveStatusLabel, leaveStatusVariant, leaveTypeLabel } from "@/components/leave/types";
import type { LeaveItem, LeaveListResponse } from "@/components/leave/types";
import { FilterPopover, fieldLabelClass, selectClass } from "@/components/reports/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/components/reports/period-filter";
import { SearchInput } from "@/components/reports/search-input";
import { useDebouncedValue } from "@/components/reports/use-debounced-search";
import { useToast } from "@/providers/toast-provider";

const typeTabs = [
  { value: "", label: "Semua" },
  { value: "SAKIT", label: "Sakit" },
  { value: "IZIN", label: "Izin" },
  { value: "LAINNYA", label: "Lainnya" },
];

export default function LeaveHistoryPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<LeaveItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [range, setRange] = useState(currentMonthRange);
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<LeaveItem | null>(null);
  const debouncedSearch = useDebouncedValue(search, () => setPage(1));

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit), startDate: range.startDate, endDate: range.endDate });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (type) params.set("type", type);
    if (status) params.set("status", status);
    try {
      const response = await apiFetch(`/leave-requests?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as LeaveListResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat riwayat izin", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, range, debouncedSearch, type, status, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<LeaveItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[21%]", render: (row) => <div><p className="font-medium text-slate-700">{row.user.nama}</p><p className="text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "type", header: "Jenis", className: "w-[9%]", render: (row) => <span className="text-slate-600">{leaveTypeLabel[row.type]}</span> },
    { key: "date", header: "Tanggal Izin", className: "w-[19%]", render: (row) => <span className="text-slate-600">{formatDateRangeID(row.startDate, row.endDate)}</span> },
    { key: "reason", header: "Alasan", className: "w-[20%]", render: (row) => <span className="line-clamp-2 text-slate-500">{row.reason}</span> },
    { key: "reviewer", header: "Diproses", className: "w-[14%]", render: (row) => row.reviewedBy ? <div><p className="text-slate-600">{row.reviewedBy.nama}</p>{row.reviewedAt && <p className="text-[11px] text-slate-500">{formatDateTimeID(row.reviewedAt)}</p>}</div> : <span className="text-slate-400">-</span> },
    { key: "status", header: "Status", className: "w-[8%]", render: (row) => <Badge variant={leaveStatusVariant[row.status]}>{leaveStatusLabel[row.status]}</Badge> },
    { key: "aksi", header: "Aksi", className: "w-[8%] text-center", render: (row) => <Button size="sm" variant="secondary" onClick={() => setSelected(row)}>Detail</Button> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                {typeTabs.map((tab) => (
                  <button key={tab.label} type="button" onClick={() => { setType(tab.value); setPage(1); }} aria-pressed={type === tab.value} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${type === tab.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>
                ))}
              </div>
              <PeriodFilter value={range} onChange={(value) => { setRange(value); setPage(1); }} />
            </div>
          }
          right={
            <>
              <FilterPopover title="Filter Izin" active={Boolean(status)} onReset={() => { setStatus(""); setPage(1); }}>
                <div>
                  <label className={fieldLabelClass}>Status pengajuan</label>
                  <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status" className={selectClass}>
                    <option value="">Semua status</option>
                    <option value="PENDING">Menunggu</option>
                    <option value="APPROVED">Disetujui</option>
                    <option value="REJECTED">Ditolak</option>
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
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat riwayat izin..." emptyMessage="Riwayat izin dan sakit tidak ditemukan pada periode ini." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="pengajuan" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>

      <LeaveDetailModal leave={selected} onClose={() => setSelected(null)} onReviewed={() => { setSelected(null); setRefreshKey((value) => value + 1); }} />
    </section>
  );
}
