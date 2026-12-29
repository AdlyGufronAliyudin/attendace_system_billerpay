"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { toErrorMessage } from "@/shared/api/api-client";
import { Button } from "@/shared/components/ui/button";
import { fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { ListPage } from "@/shared/components/ui/list-page";
import { Modal } from "@/shared/components/ui/modal";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { formatDateID } from "@/shared/lib/dates";
import { useToast } from "@/shared/providers/toast-provider";
import { shiftTemplatesApi } from "@/features/shift-templates/api/shift-templates-api";
import type { AssignmentQuery } from "@/features/shift-templates/api/shift-templates-api";
import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { AssignmentTable } from "@/features/shift-templates/components/assignment-table";
import { useAssignmentReferences } from "@/features/shift-templates/hooks/use-assignment-references";
import type { AssignmentRow } from "@/features/shift-templates/types";

const isRangeInvalid = (start: string, end: string) => start !== "" && end !== "" && end < start;

/** Rentang tanggal terbalik tidak dikirim ke server; pesannya tampil di filter. */
async function fetchAssignments(query: AssignmentQuery) {
  if (isRangeInvalid(query.startDate, query.endDate)) {
    return { data: [], meta: { page: 1, limit: query.limit, total: 0, totalPages: 1 } };
  }
  return shiftTemplatesApi.assignments(query);
}

export function ScheduleAssignmentView() {
  const { toast } = useToast();
  const { shifts, jabatan } = useAssignmentReferences();
  const list = usePaginatedList(fetchAssignments, { jabatanId: "", startDate: "", endDate: "" }, "Gagal memuat penugasan");
  const { filters, updateFilters } = list;

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AssignmentRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssignmentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const params = new URLSearchParams({ userId: String(deleteTarget.user.id), date: deleteTarget.date });
      await shiftTemplatesApi.removeAssignments(params);
      toast({ type: "success", title: "Penugasan dihapus", description: "Jadwal kembali mengikuti template jabatan." });
      setDeleteTarget(null);
      list.reload();
    } catch (error) {
      toast({ type: "error", title: "Gagal menghapus penugasan", description: toErrorMessage(error) });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <ListPage
      list={list}
      itemLabel="penugasan"
      table={
        <AssignmentTable
          rows={list.items}
          loading={list.loading}
          offset={list.offset}
          onEdit={(row) => { setEditing(row); setFormOpen(true); }}
          onDelete={setDeleteTarget}
        />
      }
      toolbar={{
        actions: [{ label: "Penugasan", icon: <Plus size={14} />, onClick: () => { setEditing(null); setFormOpen(true); } }],
        filter: {
          title: "Filter Penugasan",
          active: Boolean(filters.jabatanId || filters.startDate || filters.endDate),
          onReset: list.resetFilters,
          content: (
            <>
              <label className={fieldLabelClass}>Jabatan
                <select value={filters.jabatanId} onChange={(event) => updateFilters({ jabatanId: event.target.value })} className={selectClass}>
                  <option value="">Semua jabatan</option>
                  {jabatan.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                </select>
              </label>
              <label className={fieldLabelClass}>Dari tanggal
                <input type="date" value={filters.startDate} onChange={(event) => updateFilters({ startDate: event.target.value })} className={selectClass} />
              </label>
              <label className={fieldLabelClass}>Sampai tanggal
                <input type="date" min={filters.startDate} value={filters.endDate} onChange={(event) => updateFilters({ endDate: event.target.value })} className={selectClass} />
              </label>
              {isRangeInvalid(filters.startDate, filters.endDate) && <p className="text-xs text-red-600">Tanggal akhir lebih awal dari tanggal awal.</p>}
            </>
          ),
        },
        search: { value: list.search, onChange: list.setSearch, placeholder: "Cari pegawai..." },
        refresh: { loading: list.loading, onClick: list.reload },
      }}
    >
      <AssignmentFormModal
        open={formOpen}
        editing={editing}
        shifts={shifts}
        onClose={() => setFormOpen(false)}
        onSaved={() => { setFormOpen(false); list.reload(); }}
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
    </ListPage>
  );
}
