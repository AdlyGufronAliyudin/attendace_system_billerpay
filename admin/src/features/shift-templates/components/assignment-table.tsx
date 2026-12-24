"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MoreVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { selectClass } from "@/shared/components/ui/filter-popover";
import { shiftTemplatesApi } from "@/features/shift-templates/api/shift-templates-api";
import { formatDateID } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { Modal } from "@/shared/components/ui/modal";
import { Pagination } from "@/shared/components/ui/pagination";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { useToast } from "@/shared/providers/toast-provider";
import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { contrastText } from "@/features/shift-templates/types";
import type {
  AssignmentRow,
  JabatanLite,
  Shift,
} from "@/features/shift-templates/types";

function RowActions({
  row,
  onEdit,
  onDelete,
}: {
  row: AssignmentRow;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(
    null,
  );

  function toggleMenu() {
    if (position) return setPosition(null);
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      top: Math.min(rect.bottom + 5, window.innerHeight - 120),
      left: Math.max(8, Math.min(rect.right - 160, window.innerWidth - 168)),
    });
  }

  const run = (action: () => void) => {
    setPosition(null);
    action();
  };

  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label={`Aksi penugasan ${row.user.nama}`}
        aria-expanded={Boolean(position)}
        className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
      >
        <MoreVertical size={16} />
      </button>

      {position && (
        <>
          <button
            type="button"
            aria-label="Tutup menu aksi"
            className="fixed inset-0 z-[80] cursor-default"
            onClick={() => setPosition(null)}
          />
          <div
            style={{ top: position.top, left: position.left }}
            className="fixed z-[90] w-40 rounded-lg border border-slate-200 bg-white p-1 text-left shadow-xl"
          >
            <button
              type="button"
              onClick={() => run(onEdit)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={14} />
              Edit
            </button>
            <button
              type="button"
              onClick={() => run(onDelete)}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 size={14} />
              Hapus
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function AssignmentTable({
  shifts,
  jabatan,
}: {
  shifts: Shift[];
  jabatan: JabatanLite[];
}) {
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
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssignmentRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssignmentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const rangeInvalid = startDate !== "" && endDate !== "" && endDate < startDate;
  const hasFilter = Boolean(jabatanFilter || startDate || endDate);

  const load = useCallback(async () => {
    if (rangeInvalid) return;
    const current = ++requestId.current;
    setLoading(true);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (jabatanFilter) params.set("jabatanId", jabatanFilter);
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    try {
      const body = await shiftTemplatesApi.assignments(params);
      if (current !== requestId.current) return;
      setItems(body.data);
      setMeta({ total: body.meta.total, totalPages: body.meta.totalPages });
    } catch (error) {
      if (current === requestId.current) {
        toast({
          type: "error",
          title: "Gagal memuat penugasan",
          description:
            error instanceof Error ? error.message : "Periksa koneksi API.",
        });
      }
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [
    page,
    limit,
    debouncedSearch,
    jabatanFilter,
    startDate,
    endDate,
    rangeInvalid,
    toast,
  ]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openCreate() {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(row: AssignmentRow) {
    setEditing(row);
    setFormOpen(true);
  }

  function resetFilters() {
    setJabatanFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const params = new URLSearchParams({
        userId: String(deleteTarget.user.id),
        date: deleteTarget.date,
      });
      await shiftTemplatesApi.removeAssignments(params);
      toast({
        type: "success",
        title: "Penugasan dihapus",
        description: "Jadwal kembali mengikuti template jabatan.",
      });
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({
        type: "error",
        title: "Gagal menghapus penugasan",
        description:
          error instanceof Error ? error.message : "Silakan coba kembali.",
      });
    } finally {
      setDeleting(false);
    }
  }

    const columns: DataTableColumn<AssignmentRow>[] = [
    {
      key: "user",
      header: "Pegawai",
      className: "w-56 min-w-[224px] max-w-[224px]",
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-800">{row.user.nama}</p>
          <p className="truncate text-xs text-slate-500">
            {row.user.employeeCode}
            {row.user.jabatan ? ` · ${row.user.jabatan.name}` : ""}
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Tanggal",
      className: "w-40 min-w-[160px] whitespace-nowrap",
      render: (row) => (
        <span className="text-slate-700">
          {formatDateID(row.date, {
            weekday: "short",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal",
      className: "w-56 min-w-[224px]",
      render: (row) =>
        row.isDayOff ? (
          <span className="inline-flex whitespace-nowrap rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            Libur
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {row.shifts.map((shift) => (
              <span
                key={shift.id}
                title={`${shift.name} (${shift.startTime}–${shift.endTime})`}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-micro font-bold"
                style={{
                  backgroundColor: shift.color,
                  color: contrastText(shift.color),
                }}
              >
                <span>{shift.code}</span>
                <span className="font-normal tabular-nums opacity-90">
                  {shift.startTime}–{shift.endTime}
                </span>
              </span>
            ))}
          </div>
        ),
    },
    {
      key: "note",
      header: "Catatan",
      className: "w-52 min-w-[208px] max-w-[208px]",
      render: (row) =>
        row.note ? (
          <span
            title={row.note}
            className="block truncate text-xs text-slate-600"
          >
            {row.note}
          </span>
        ) : (
          <span className="text-xs text-slate-400">–</span>
        ),
    },
    {
      key: "by",
      header: "Ditugaskan Oleh",
      className: "w-36 min-w-[144px] max-w-[144px] whitespace-nowrap",
      render: (row) => (
        <span
          title={row.createdBy.nama}
          className="block truncate text-xs text-slate-600"
        >
          {row.createdBy.nama}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      className: "w-16 min-w-[64px] text-center",
      render: (row) => (
        <RowActions
          row={row}
          onEdit={() => openEdit(row)}
          onDelete={() => setDeleteTarget(row)}
        />
      ),
    },
  ];


  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          actions={[
            {
              label: "Penugasan",
              icon: <Plus size={14} />,
              onClick: openCreate,
            },
          ]}
          filter={{
            title: "Filter Penugasan",
            width: "w-64",
            active: hasFilter,
            onReset: resetFilters,
            content: (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Jabatan
                  </label>
                  <select
                    value={jabatanFilter}
                    onChange={(event) => {
                      setJabatanFilter(event.target.value);
                      setPage(1);
                    }}
                    className={selectClass}
                  >
                    <option value="">Semua jabatan</option>
                    {jabatan.map((item) => (
                      <option key={item.id} value={String(item.id)}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Dari tanggal
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(event) => {
                      setStartDate(event.target.value);
                      setPage(1);
                    }}
                    className={selectClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Sampai tanggal
                  </label>
                  <input
                    type="date"
                    min={startDate}
                    value={endDate}
                    onChange={(event) => {
                      setEndDate(event.target.value);
                      setPage(1);
                    }}
                    className={selectClass}
                  />
                </div>

                {rangeInvalid && (
                  <p className="text-xs text-red-600">
                    Tanggal akhir lebih awal dari tanggal awal.
                  </p>
                )}
              </div>
            ),
          }}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: "Cari pegawai...",
          }}
          refresh={{
            loading,
            onClick: () => setRefreshKey((value) => value + 1),
          }}
        />
      </div>

      <div className="min-h-0 flex-1">
        <DataTable
          columns={columns}
          rows={items}
          rowKey={(row) => row.id}
          loading={loading}
          loadingMessage="Memuat penugasan..."
          emptyMessage="Belum ada penugasan manual. Semua jadwal pegawai masih mengikuti template jabatan."
        />
      </div>

      <div className="shrink-0">
        <Pagination
          itemLabel="penugasan"
          page={Math.min(page, meta.totalPages || 1)}
          totalPages={Math.max(meta.totalPages, 1)}
          total={meta.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      </div>

      <AssignmentFormModal
        open={formOpen}
        editing={editing}
        shifts={shifts}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          setRefreshKey((value) => value + 1);
        }}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title="Hapus Penugasan"
        width="max-w-md"
        closeDisabled={deleting}
      >
        {deleteTarget && (
          <div className="space-y-5">
            <p className="text-sm leading-6 text-slate-600">
              Hapus penugasan{" "}
              <strong className="text-slate-800">
                {deleteTarget.user.nama}
              </strong>{" "}
              pada{" "}
              {formatDateID(deleteTarget.date, {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              ? Jadwal tanggal itu kembali mengikuti template jabatan.
            </p>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="secondary"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                onClick={() => void handleDelete()}
                loading={deleting}
              >
                Ya, Hapus
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
