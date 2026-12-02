"use client";

import { useCallback, useEffect, useState } from "react";
import { Filter, RefreshCw, Search, X } from "lucide-react";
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
import type { LeaveItem, LeaveListResponse, LeaveStatus } from "@/components/leave/types";
import { useToast } from "@/providers/toast-provider";

const statusTabs: { value: "" | LeaveStatus; label: string }[] = [
  { value: "PENDING", label: "Menunggu" },
  { value: "APPROVED", label: "Disetujui" },
  { value: "REJECTED", label: "Ditolak" },
  { value: "", label: "Semua" },
];

export default function LeaveRequestsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<LeaveItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<"" | LeaveStatus>("PENDING");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selected, setSelected] = useState<LeaveItem | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (status) params.set("status", status);
    if (type) params.set("type", type);
    try {
      const response = await apiFetch(`/leave-requests?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as LeaveListResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat pengajuan izin", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, status, type, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<LeaveItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <div><p className="font-medium text-slate-700">{row.user.nama}</p><p className="text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "type", header: "Jenis", className: "w-[9%]", render: (row) => <span className="text-slate-600">{leaveTypeLabel[row.type]}</span> },
    { key: "date", header: "Tanggal Izin", className: "w-[20%]", render: (row) => <span className="text-slate-600">{formatDateRangeID(row.startDate, row.endDate)}</span> },
    { key: "created", header: "Diajukan", className: "w-[15%]", render: (row) => <span className="text-slate-500">{formatDateTimeID(row.createdAt)}</span> },
    { key: "status", header: "Status", className: "w-[11%]", render: (row) => <Badge variant={leaveStatusVariant[row.status]}>{leaveStatusLabel[row.status]}</Badge> },
    { key: "aksi", header: "Aksi", className: "w-[10%] text-center", render: (row) => <Button size="sm" variant={row.status === "PENDING" ? "primary" : "secondary"} onClick={() => setSelected(row)}>{row.status === "PENDING" ? "Periksa" : "Detail"}</Button> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
              {statusTabs.map((tab) => (
                <button key={tab.label} type="button" onClick={() => { setStatus(tab.value); setPage(1); }} aria-pressed={status === tab.value} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${status === tab.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>
              ))}
            </div>
          }
          right={
            <>
              <div className="relative">
                <Button variant="secondary" onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen}><Filter size={15}/>Filter{type && <span className="size-1.5 rounded-full bg-blue-600"/>}</Button>
                {filterOpen && <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Filter Izin</p><button type="button" onClick={() => setFilterOpen(false)} aria-label="Tutup filter" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X size={15}/></button></div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Jenis izin</label>
                  <select value={type} onChange={(event) => { setType(event.target.value); setPage(1); }} aria-label="Filter jenis" className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"><option value="">Semua jenis</option><option value="SAKIT">Sakit</option><option value="IZIN">Izin</option><option value="LAINNYA">Lainnya</option></select>
                  <div className="mt-3 flex justify-end"><Button size="sm" variant="ghost" onClick={() => { setType(""); setPage(1); }}>Reset</Button><Button size="sm" onClick={() => setFilterOpen(false)}>Terapkan</Button></div>
                </div>}
              </div>
              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari pegawai..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500" /></div>
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat pengajuan izin..." emptyMessage={status === "PENDING" ? "Tidak ada pengajuan izin yang menunggu." : "Pengajuan izin tidak ditemukan."} />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="pengajuan" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>

      <LeaveDetailModal leave={selected} onClose={() => setSelected(null)} onReviewed={() => { setSelected(null); setRefreshKey((value) => value + 1); }} />
    </section>
  );
}
