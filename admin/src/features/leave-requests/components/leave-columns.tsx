import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { EmployeeCell } from "@/shared/components/ui/employee-cell";
import { formatDateRangeID, formatDateTimeID } from "@/shared/lib/dates";
import { leaveStatusLabel, leaveStatusVariant, leaveTypeLabel } from "@/features/leave-requests/types";
import type { LeaveItem } from "@/features/leave-requests/types";

type Options = { offset: number; onSelect: (item: LeaveItem) => void };

export function getLeaveRequestColumns({ offset, onSelect }: Options): DataTableColumn<LeaveItem>[] {
  return [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => offset + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[22%]", render: (row) => <EmployeeCell user={row.user} /> },
    { key: "type", header: "Jenis", className: "w-[9%]", render: (row) => <span className="text-slate-600">{leaveTypeLabel[row.type]}</span> },
    { key: "date", header: "Tanggal Izin", className: "w-[20%]", render: (row) => <span className="text-slate-600">{formatDateRangeID(row.startDate, row.endDate)}</span> },
    { key: "created", header: "Diajukan", className: "w-[15%]", render: (row) => <span className="text-slate-500">{formatDateTimeID(row.createdAt)}</span> },
    { key: "status", header: "Status", className: "w-[11%]", render: (row) => <Badge variant={leaveStatusVariant[row.status]}>{leaveStatusLabel[row.status]}</Badge> },
    { key: "aksi", header: "Aksi", className: "w-[10%] text-center", render: (row) => <Button size="sm" variant={row.status === "PENDING" ? "primary" : "secondary"} onClick={() => onSelect(row)}>{row.status === "PENDING" ? "Periksa" : "Detail"}</Button> },
  ];
}

export function getLeaveHistoryColumns({ offset, onSelect }: Options): DataTableColumn<LeaveItem>[] {
  return [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => offset + index + 1 },
    { key: "user", header: "Pegawai", className: "w-[21%]", render: (row) => <EmployeeCell user={row.user} /> },
    { key: "type", header: "Jenis", className: "w-[9%]", render: (row) => <span className="text-slate-600">{leaveTypeLabel[row.type]}</span> },
    { key: "date", header: "Tanggal Izin", className: "w-[19%]", render: (row) => <span className="text-slate-600">{formatDateRangeID(row.startDate, row.endDate)}</span> },
    { key: "reason", header: "Alasan", className: "w-[20%]", render: (row) => <span className="line-clamp-2 text-slate-500">{row.reason}</span> },
    { key: "reviewer", header: "Diproses", className: "w-[14%]", render: (row) => row.reviewedBy ? <div><p className="text-slate-600">{row.reviewedBy.nama}</p>{row.reviewedAt && <p className="text-[11px] text-slate-500">{formatDateTimeID(row.reviewedAt)}</p>}</div> : <span className="text-slate-400">-</span> },
    { key: "status", header: "Status", className: "w-[8%]", render: (row) => <Badge variant={leaveStatusVariant[row.status]}>{leaveStatusLabel[row.status]}</Badge> },
    { key: "aksi", header: "Aksi", className: "w-[8%] text-center", render: (row) => <Button size="sm" variant="secondary" onClick={() => onSelect(row)}>Detail</Button> },
  ];
}
