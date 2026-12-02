"use client";

import { useCallback, useEffect, useState } from "react";
import { Filter, Plus, RefreshCw, Search, X } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { OvertimeFormModal } from "@/components/overtime/overtime-form-modal";
import type { OvertimeItem, OvertimeListResponse } from "@/components/overtime/types";
import { useToast } from "@/providers/toast-provider";

export default function OvertimePage() {
  const { toast } = useToast();
  const [items, setItems] = useState<OvertimeItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<OvertimeItem | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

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
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    try {
      const response = await apiFetch(`/overtime?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as OvertimeListResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat data lembur", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, status, startDate, endDate, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  async function handleCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const response = await apiFetch(`/overtime/${cancelTarget.id}/cancel`, { method: "PATCH" });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: "Lembur dibatalkan" });
      setCancelTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({ type: "error", title: "Gagal membatalkan lembur", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setCancelling(false);
    }
  }

  const columns: DataTableColumn<OvertimeItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <div><p className="font-medium text-slate-700">{row.user.nama}</p><p className="text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "date", header: "Tanggal", className: "w-[13%]", render: (row) => <span className="text-slate-600">{formatDateID(row.date)}</span> },
    { key: "time", header: "Jam", className: "w-[11%]", render: (row) => <span className="tabular-nums text-slate-600">{row.startTime} - {row.endTime}</span> },
    { key: "reason", header: "Alasan", className: "w-[20%]", render: (row) => <span className="line-clamp-2 text-slate-500">{row.reason}</span> },
    { key: "by", header: "Ditugaskan oleh", className: "w-[13%]", render: (row) => <span className="text-slate-600">{row.assignedBy.nama}</span> },
    { key: "status", header: "Status", className: "w-[8%]", render: (row) => <Badge variant={row.status === "ASSIGNED" ? "success" : "default"}>{row.status === "ASSIGNED" ? "Ditugaskan" : "Dibatalkan"}</Badge> },
    { key: "aksi", header: "Aksi", className: "w-[8%] text-center", render: (row) => row.status === "ASSIGNED" ? <Button size="sm" variant="secondary" onClick={() => setCancelTarget(row)}>Batalkan</Button> : null },
  ];

  const filterClass = "h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500";

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<Button onClick={() => setFormOpen(true)}><Plus size={17} />Tugaskan Lembur</Button>}
          right={
            <>
              <div className="relative">
                <Button variant="secondary" onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen}><Filter size={15}/>Filter{(status || startDate || endDate) && <span className="size-1.5 rounded-full bg-blue-600"/>}</Button>
                {filterOpen && <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Filter Lembur</p><button type="button" onClick={() => setFilterOpen(false)} aria-label="Tutup filter" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X size={15}/></button></div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Status</label>
                  <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} aria-label="Filter status" className={`${filterClass} mb-3 w-full`}><option value="">Semua status</option><option value="ASSIGNED">Ditugaskan</option><option value="CANCELLED">Dibatalkan</option></select>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Dari tanggal</label>
                  <input type="date" value={startDate} max={endDate || undefined} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} aria-label="Dari tanggal" className={`${filterClass} mb-3 w-full`} />
                  <label className="mb-1 block text-xs font-medium text-slate-600">Sampai tanggal</label>
                  <input type="date" value={endDate} min={startDate || undefined} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} aria-label="Sampai tanggal" className={`${filterClass} w-full`} />
                  <div className="mt-3 flex justify-end"><Button size="sm" variant="ghost" onClick={() => { setStatus(""); setStartDate(""); setEndDate(""); setPage(1); }}>Reset</Button><Button size="sm" onClick={() => setFilterOpen(false)}>Terapkan</Button></div>
                </div>}
              </div>
              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari pegawai..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500" /></div>
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat data lembur..." emptyMessage="Belum ada data lembur." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="lembur" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>

      <OvertimeFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); setPage(1); setRefreshKey((value) => value + 1); }} />

      <Modal open={Boolean(cancelTarget)} onClose={() => !cancelling && setCancelTarget(null)} title="Batalkan Lembur" description={cancelTarget ? `${cancelTarget.user.nama} · ${formatDateID(cancelTarget.date)} · ${cancelTarget.startTime}-${cancelTarget.endTime}` : undefined} width="max-w-md" closeDisabled={cancelling}>
        <p className="text-sm text-slate-600">Penugasan lembur ini akan dibatalkan dan tidak dihitung lagi. Tindakan ini tidak dapat diurungkan.</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setCancelTarget(null)} disabled={cancelling}>Kembali</Button>
          <Button variant="danger" onClick={() => void handleCancel()} loading={cancelling}>Batalkan Lembur</Button>
        </div>
      </Modal>
    </section>
  );
}
