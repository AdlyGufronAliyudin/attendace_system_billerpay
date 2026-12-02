"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeftRight, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID, formatDateTimeID } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { SwapModal } from "@/components/schedules/swap-modal";
import type { SwapListResponse, SwapLog } from "@/components/schedules/types";
import { useToast } from "@/providers/toast-provider";

function Person({ name, code, date }: { name: string; code: string; date: string }) {
  return (
    <div>
      <p className="font-medium text-slate-700">{name}</p>
      <p className="text-xs text-slate-500">{code} · {formatDateID(date)}</p>
    </div>
  );
}

export default function ScheduleSwapPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<SwapLog[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (debouncedSearch) params.set("search", debouncedSearch);
    try {
      const response = await apiFetch(`/schedules/swaps?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as SwapListResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat riwayat", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<SwapLog>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "time", header: "Waktu", className: "w-[16%]", render: (row) => <span className="text-slate-600">{formatDateTimeID(row.createdAt)}</span> },
    { key: "a", header: "Jadwal 1", className: "w-[22%]", render: (row) => <Person name={row.userA.nama} code={row.userA.employeeCode} date={row.dateA} /> },
    { key: "b", header: "Jadwal 2", className: "w-[22%]", render: (row) => <Person name={row.userB.nama} code={row.userB.employeeCode} date={row.dateB} /> },
    { key: "by", header: "Dilakukan oleh", className: "w-[15%]", render: (row) => <span className="text-slate-600">{row.performedBy.nama}</span> },
    { key: "note", header: "Catatan", className: "w-[20%]", render: (row) => <span className="text-slate-500">{row.note ?? "-"}</span> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<Button onClick={() => setModalOpen(true)}><ArrowLeftRight size={16} />Tukar Jadwal</Button>}
          right={<>
            <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama / kode pegawai..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </div>
            <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
          </>}
        />
      </div>
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat riwayat tukar jadwal..." emptyMessage="Belum ada riwayat tukar jadwal." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="riwayat" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>
      <SwapModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={() => { setModalOpen(false); setPage(1); setRefreshKey((value) => value + 1); }} />
    </section>
  );
}
