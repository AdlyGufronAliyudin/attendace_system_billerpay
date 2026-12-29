import { Eye, Pencil, Power, Trash2 } from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { DataTable } from "@/shared/components/ui/data-table";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { RowActions } from "@/shared/components/ui/row-actions";
import { formatRange, rangeSpan } from "@/features/shift-templates/types";
import type { ScheduleTemplate } from "@/features/shift-templates/types";

export function TemplateTable({
  templates,
  loading,
  offset,
  emptyMessage,
  onDetail,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  templates: ScheduleTemplate[];
  loading: boolean;
  offset: number;
  emptyMessage: string;
  onDetail: (template: ScheduleTemplate) => void;
  onEdit: (template: ScheduleTemplate) => void;
  onToggleStatus: (template: ScheduleTemplate) => void;
  onDelete: (template: ScheduleTemplate) => void;
}) {
  const columns: DataTableColumn<ScheduleTemplate>[] = [
    { key: "no", header: "No", width: 56, sticky: "left", render: (_row, index) => offset + index + 1 },
    {
      key: "name",
      header: "Nama Template",
      width: 260,
      sticky: "left",
      stickyOffset: 56,
      render: (row) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-slate-800" title={row.name}>{row.name}</p>
          {row.description && <p className="truncate text-xs text-slate-500" title={row.description}>{row.description}</p>}
        </div>
      ),
    },
    { key: "jabatan", header: "Jabatan", width: 160, render: (row) => <span className="block truncate text-slate-600">{row.jabatan.name}</span> },
    { key: "pattern", header: "Pola", width: 110, render: (row) => <span className="whitespace-nowrap text-slate-600">{row.mode === "GROUP_ROTATION" ? `Rotasi ${row.groups.length} grup` : "Reguler"}</span> },
    {
      key: "period",
      header: "Masa Berlaku",
      width: 210,
      render: (row) => {
        const info = rangeSpan(row.startDate, row.endDate);
        return (
          <div className="whitespace-nowrap">
            <p className="text-slate-600">{formatRange(row.startDate, row.endDate)}</p>
            {info && <p className="text-xs text-slate-500">{info.days} hari</p>}
          </div>
        );
      },
    },
    { key: "status", header: "Status", width: 100, render: (row) => <Badge variant={row.isActive ? "success" : "default"}>{row.isActive ? "Aktif" : "Nonaktif"}</Badge> },
    {
      key: "actions",
      header: "Aksi",
      width: 64,
      sticky: "right",
      className: "text-center",
      render: (row) => (
        <RowActions
          label={`Aksi template ${row.name}`}
          actions={[
            { label: "Lihat Kalender", icon: <Eye size={14} />, onClick: () => onDetail(row) },
            { label: "Edit", icon: <Pencil size={14} />, onClick: () => onEdit(row) },
            { label: row.isActive ? "Nonaktifkan" : "Aktifkan", icon: <Power size={14} />, onClick: () => onToggleStatus(row) },
            { label: "Hapus", icon: <Trash2 size={14} />, onClick: () => onDelete(row), danger: true },
          ]}
        />
      ),
    },
  ];

  return <DataTable columns={columns} rows={templates} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat template..." emptyMessage={emptyMessage} />;
}
