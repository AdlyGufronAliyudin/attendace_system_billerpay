import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmployeeCell } from "@/shared/components/ui/employee-cell";
import { formatDateID } from "@/shared/lib/dates";
import type { OvertimeItem } from "@/features/overtime/types";

type Options = { offset: number; onCancel: (item: OvertimeItem) => void };

export function getOvertimeColumns({ offset, onCancel }: Options): DataTableColumn<OvertimeItem>[] {
  return [
    { key: "no", header: "No", width: 56, sticky: "left", render: (_row, index) => offset + index + 1 },
    { key: "user", header: "Pegawai", width: 220, render: (row) => <EmployeeCell user={row.user} /> },
    { key: "date", header: "Tanggal", width: 130, render: (row) => <span className="text-slate-600">{formatDateID(row.date)}</span> },
    { key: "time", header: "Jam", width: 120, render: (row) => <span className="tabular-nums text-slate-600">{row.startTime} - {row.endTime}</span> },
    { key: "reason", header: "Alasan", width: 220, render: (row) => <span className="line-clamp-2 text-slate-500">{row.reason}</span> },
    { key: "by", header: "Ditugaskan oleh", width: 150, render: (row) => <span className="text-slate-600">{row.assignedBy.nama}</span> },
    { key: "status", header: "Status", width: 110, render: (row) => <Badge variant={row.status === "ASSIGNED" ? "success" : "default"}>{row.status === "ASSIGNED" ? "Ditugaskan" : "Dibatalkan"}</Badge> },
    { key: "aksi", header: "Aksi", width: 110, sticky: "right", className: "text-center", render: (row) => row.status === "ASSIGNED" ? <Button size="sm" variant="secondary" onClick={() => onCancel(row)}>Batalkan</Button> : null },
  ];
}
