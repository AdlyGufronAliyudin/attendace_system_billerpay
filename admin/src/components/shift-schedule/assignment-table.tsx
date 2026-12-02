"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Filter, MoreVertical, Pencil, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { formatDateID } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";
import { AssignmentFormModal } from "./assignment-form-modal";
import { contrastText } from "./types";
import type { AssignmentListResponse, AssignmentRow, JabatanLite, Shift } from "./types";

function RowActions({ row, onEdit, onDelete }: { row: AssignmentRow; onEdit: () => void; onDelete: () => void }) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  function toggleMenu() {
    if (position) return setPosition(null);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({ top: Math.min(rect.bottom + 5, window.innerHeight - 120), left: Math.max(8, Math.min(rect.right - 160, window.innerWidth - 168)) });
  }
  const run = (action: () => void) => { setPosition(null); action(); };
  return <div className="flex justify-center">
    <button ref={buttonRef} type="button" onClick={toggleMenu} aria-label={`Aksi penugasan ${row.user.nama}`} aria-expanded={Boolean(position)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"><MoreVertical size={16} /></button>
    {position && <>
      <button type="button" aria-label="Tutup menu aksi" className="fixed inset-0 z-[80] cursor-default" onClick={() => setPosition(null)} />
      <div style={{ top: position.top, left: position.left }} className="fixed z-[90] w-40 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-xl">
        <button type="button" onClick={() => run(onEdit)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"><Pencil size={14} />Edit</button>
        <button type="button" onClick={() => run(onDelete)} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-red-600 hover:bg-red-50"><Trash2 size={14} />Hapus</button>
      </div>
    </>}
  </div>;
}

export function AssignmentTable({ shifts, jabatan }: { shifts: Shift[]; jabatan: JabatanLite[] }) {
  const { toast } = useToast();
  const [items, setItems] = useState<AssignmentRow[]>([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [jabatanFilter, setJabatanFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssignmentRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssignmentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => { setDebouncedSearch(search.trim()); setPage(1); }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const rangeInvalid = startDate !== "" && endDate !== "" && endDate < startDate;
  const hasFilter = Boolean(jabatanFilter || startDate || endDate);

  const load = useCallback(async () => {
    if (rangeInvalid) return;
    const current = ++requestId.current;
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (jabatanFilter) params.set("jabatanId", jabatanFilter);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);
    try {
      const response = await apiFetch(`/schedules/assignments?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as AssignmentListResponse;
      if (current !== requestId.current) return;
      setItems(body.data);
      setMeta({ total: body.meta.total, totalPages: body.meta.totalPages });
    } catch (error) {
      if (current === requestId.current) toast({ type: "error", title: "Gagal memuat penugasan", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [page, limit, debouncedSearch, jabatanFilter, startDate, endDate, rangeInvalid, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openCreate() { setEditing(null); setFormOpen(true); }
  function openEdit(row: AssignmentRow) { setEditing(row); setFormOpen(true); }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const params = new URLSearchParams({ userId: String(deleteTarget.user.id), date: deleteTarget.date });
      const response = await apiFetch(`/schedules/assignments?${params.toString()}`, { method: "DELETE" });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: "Penugasan dihapus", description: "Jadwal kembali mengikuti template jabatan." });
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({ type: "error", title: "Gagal menghapus penugasan", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setDeleting(false);
    }
  }

  const columns: DataTableColumn<AssignmentRow>[] = [
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <div className="min-w-0"><p className="truncate font-medium text-slate-800">{row.user.nama}</p><p className="truncate text-xs text-slate-500">{row.user.employeeCode}{row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}</p></div> },
    { key: "date", header: "Tanggal", className: "w-[18%]", render: (row) => <span className="text-slate-700">{formatDateID(row.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span> },
    {
      key: "schedule", header: "Jadwal", className: "w-[24%]",
      render: (row) => row.isDayOff
        ? <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">Libur</span>
        : <div className="flex flex-wrap gap-1.5">{row.shifts.map((shift) => <span key={shift.id} title={`${shift.name} ${shift.startTime}-${shift.endTime}`} className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>{shift.code}<span className="font-normal tabular-nums opacity-90">{shift.startTime}-{shift.endTime}</span></span>)}</div>,
    },
    { key: "note", header: "Catatan", className: "w-[18%]", render: (row) => row.note ? <span className="line-clamp-2 text-xs text-slate-600">{row.note}</span> : <span className="text-xs text-slate-400">–</span> },
    { key: "by", header: "Ditugaskan Oleh", className: "w-[12%]", render: (row) => <span className="text-xs text-slate-600">{row.createdBy.nama}</span> },
    { key: "actions", header: "Aksi", className: "w-[6%] text-center", render: (row) => <RowActions row={row} onEdit={() => openEdit(row)} onDelete={() => setDeleteTarget(row)} /> },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={<Button onClick={openCreate}><Plus size={16} />Tambah Penugasan</Button>}
          right={<>
            <div className="relative">
              <Button variant="secondary" onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen}><Filter size={15} />Filter{hasFilter && <span className="size-1.5 rounded-full bg-blue-600" />}</Button>
              {filterOpen && <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-slate-800">Filter Penugasan</p><button type="button" onClick={() => setFilterOpen(false)} aria-label="Tutup filter" className="rounded p-1 text-slate-400 hover:bg-slate-100"><X size={15} /></button></div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Jabatan</label>
                <select value={jabatanFilter} onChange={(event) => { setJabatanFilter(event.target.value); setPage(1); }} className="mb-3 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"><option value="">Semua jabatan</option>{jabatan.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}</select>
                <label className="mb-1 block text-xs font-medium text-slate-600">Dari tanggal</label>
                <input type="date" value={startDate} onChange={(event) => { setStartDate(event.target.value); setPage(1); }} className="mb-3 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500" />
                <label className="mb-1 block text-xs font-medium text-slate-600">Sampai tanggal</label>
                <input type="date" min={startDate} value={endDate} onChange={(event) => { setEndDate(event.target.value); setPage(1); }} className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500" />
                {rangeInvalid && <p className="mt-2 text-xs text-red-600">Tanggal akhir lebih awal dari tanggal awal.</p>}
                <div className="mt-4 flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => { setJabatanFilter(""); setStartDate(""); setEndDate(""); setPage(1); }}>Reset</Button><Button size="sm" onClick={() => setFilterOpen(false)}>Terapkan</Button></div>
              </div>}
            </div>
            <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari pegawai..." className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </div>
            <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
          </>}
        />
      </div>

      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat penugasan..." emptyMessage="Belum ada penugasan manual. Semua jadwal pegawai masih mengikuti template jabatan." />
      </div>

      <div className="shrink-0">
        <Pagination itemLabel="penugasan" page={Math.min(page, meta.totalPages || 1)} totalPages={Math.max(meta.totalPages, 1)} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>

      <AssignmentFormModal open={formOpen} editing={editing} shifts={shifts} onClose={() => setFormOpen(false)} onSaved={() => { setFormOpen(false); setRefreshKey((value) => value + 1); }} />

      <Modal open={Boolean(deleteTarget)} onClose={() => !deleting && setDeleteTarget(null)} title="Hapus Penugasan" width="max-w-md" closeDisabled={deleting}>
        {deleteTarget && <div className="space-y-5">
          <p className="text-sm leading-6 text-slate-600">Hapus penugasan <strong className="text-slate-800">{deleteTarget.user.nama}</strong> pada {formatDateID(deleteTarget.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}? Jadwal tanggal itu kembali mengikuti template jabatan.</p>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)} disabled={deleting}>Batal</Button>
            <Button variant="danger" onClick={() => void handleDelete()} loading={deleting}>Ya, Hapus</Button>
          </div>
        </div>}
      </Modal>
    </div>
  );
}
