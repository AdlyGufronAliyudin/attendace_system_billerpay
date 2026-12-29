import { Pencil, Trash2 } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { RowActions } from "@/shared/components/ui/row-actions";
import { formatDateID } from "@/shared/lib/dates";
import { contrastText } from "@/features/shift-templates/types";
import type { AssignmentRow } from "@/features/shift-templates/types";

export function AssignmentTable({
  rows,
  loading,
  offset,
  onEdit,
  onDelete,
}: {
  rows: AssignmentRow[];
  loading: boolean;
  offset: number;
  onEdit: (row: AssignmentRow) => void;
  onDelete: (row: AssignmentRow) => void;
}) {
  const columns: DataTableColumn<AssignmentRow>[] = [
    { key: "no", header: "No", width: 56, sticky: "left", render: (_row, index) => offset + index + 1 },
    {
      key: "user",
      header: "Pegawai",
      width: 200,
      sticky: "left",
      stickyOffset: 56,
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
      width: 150,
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
      width: 220,
      render: (row) =>
        row.isDayOff ? (
          <Badge>Libur</Badge>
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
      width: 160,
      render: (row) =>
        row.note ? (
          <span
            title={row.note}
            className="block truncate text-xs text-slate-600"
          >
            {row.note}
          </span>
        ) : (
          <span className="text-xs text-slate-500">–</span>
        ),
    },
    {
      key: "by",
      header: "Ditugaskan Oleh",
      width: 150,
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
      width: 64,
      sticky: "right",
      className: "text-center",
      render: (row) => (
        <RowActions
          label={`Aksi penugasan ${row.user.nama}`}
          actions={[
            { label: "Edit", icon: <Pencil size={14} />, onClick: () => onEdit(row) },
            { label: "Hapus", icon: <Trash2 size={14} />, onClick: () => onDelete(row), danger: true },
          ]}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      loading={loading}
      loadingMessage="Memuat penugasan..."
      emptyMessage="Belum ada penugasan manual. Semua jadwal pegawai masih mengikuti template jabatan."
    />
  );
}
