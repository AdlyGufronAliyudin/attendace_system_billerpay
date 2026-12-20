"use client";

import { useRef, useState } from "react";
import { MoreVertical, Eye, Pencil, UserX, UserCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import type { Employee } from "./types";
import { formatDate, formatRtRw } from "./utils";
import { EmployeeAvatar } from "./employee-avatar";

function EmployeeActionCell({
  employee,
  onDetail,
  onEdit,
  onToggleStatus,
}: {
  employee: Employee;
  onDetail: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onToggleStatus: (employee: Employee) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  function toggleMenu() {
    if (position) {
      setPosition(null);
      return;
    }
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPosition({
      top: Math.min(rect.bottom + 5, window.innerHeight - 150),
      left: Math.max(8, Math.min(rect.right - 160, window.innerWidth - 168)),
    });
  }

  return (
    <div className="flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-label={`Aksi ${employee.nama}`}
        aria-expanded={Boolean(position)}
        className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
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
              onClick={() => {
                setPosition(null);
                onDetail(employee);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Eye size={14} />
              Lihat Detail
            </button>
            <button
              onClick={() => {
                setPosition(null);
                onEdit(employee);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Pencil size={14} />
              Edit
            </button>
            <button
              onClick={() => {
                setPosition(null);
                onToggleStatus(employee);
              }}
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs text-slate-700 hover:bg-slate-50"
            >
              {employee.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
              {employee.isActive ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function EmployeeTable({
  employees,
  loading,
  page,
  limit,
  onDetail,
  onEdit,
  onToggleStatus,
}: {
  employees: Employee[];
  loading: boolean;
  page: number;
  limit: number;
  onDetail: (employee: Employee) => void;
  onEdit: (employee: Employee) => void;
  onToggleStatus: (employee: Employee) => void;
}) {
  const text = (value: string | null | undefined) => (value ? <span className="text-slate-600">{value}</span> : <span className="text-slate-400">-</span>);

  const columns: DataTableColumn<Employee>[] = [
    {
      key: "no",
      header: "No",
      width: 56,
      sticky: "left",
      stickyOffset: 0,
      render: (_row, index) => (page - 1) * limit + index + 1,
    },
    {
      key: "nik",
      header: "NIK",
      width: 170,
      sticky: "left",
      stickyOffset: 56,
      render: (row) => <span className="font-medium tabular-nums text-slate-700">{row.profile?.nik ?? "-"}</span>,
    },
    {
      key: "nama",
      header: "Nama Lengkap",
      width: 220,
      sticky: "left",
      stickyOffset: 226,
      render: (row) => (
        <span className="flex items-center gap-2">
          <EmployeeAvatar userId={row.id} photoKey={row.photoKey} name={row.nama} />
          <span className="min-w-0 truncate font-medium text-slate-700">{row.nama}</span>
        </span>
      ),
    },
    {
      key: "employeeCode",
      header: "ID Pegawai",
      width: 120,
      render: (row) => <span className="tabular-nums text-slate-600">{row.employeeCode}</span>,
    },
    {
      key: "jabatan",
      header: "Jabatan",
      width: 160,
      render: (row) => (row.jabatan ? <span className="text-slate-600">{row.jabatan.name}</span> : <span className="text-slate-400">Belum diatur</span>),
    },
    { key: "noHp", header: "No HP", width: 130, render: (row) => text(row.profile?.noHp) },
    { key: "pendidikan", header: "Pendidikan", width: 110, render: (row) => text(row.profile?.pendidikan) },
    { key: "alamat", header: "Alamat", width: 240, render: (row) => <span className="block truncate text-slate-600" title={row.profile?.alamat ?? undefined}>{row.profile?.alamat ?? "-"}</span> },
    { key: "rtrw", header: "RT/RW", width: 90, render: (row) => <span className="text-slate-600">{formatRtRw(row.profile?.rt, row.profile?.rw)}</span> },
    { key: "desa", header: "Desa", width: 150, render: (row) => text(row.profile?.desa) },
    { key: "kecamatan", header: "Kecamatan", width: 150, render: (row) => text(row.profile?.kecamatan) },
    { key: "kabupaten", header: "Kabupaten", width: 160, render: (row) => text(row.profile?.kabupaten) },
    { key: "provinsi", header: "Provinsi", width: 160, render: (row) => text(row.profile?.provinsi) },
    { key: "tanggalMasuk", header: "Tanggal Masuk", width: 130, render: (row) => text(row.profile?.tanggalMasuk ? formatDate(row.profile.tanggalMasuk) : null) },
    { key: "tanggalResign", header: "Tanggal Resign", width: 130, render: (row) => text(row.profile?.tanggalResign ? formatDate(row.profile.tanggalResign) : null) },
    { key: "lamaKerja", header: "Lama Kerja", width: 140, render: (row) => text(row.profile?.lamaKerja) },
    {
      key: "fingerprint",
      header: "Fingerprint",
      width: 110,
      render: () => <span className="text-slate-400">-</span>,
    },
    {
      key: "status",
      header: "Status",
      width: 100,
      render: (row) => (
        <Badge variant={row.isActive ? "success" : "default"}>
          {row.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "aksi",
      header: "Aksi",
      width: 80,
      className: "text-center",
      sticky: "right",
      render: (row) => (
        <EmployeeActionCell
          employee={row}
          onDetail={onDetail}
          onEdit={onEdit}
          onToggleStatus={onToggleStatus}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={employees}
      rowKey={(row) => row.id}
      loading={loading}
      loadingMessage="Memuat data pegawai..."
      emptyMessage="Pegawai tidak ditemukan."
    />
  );
}