"use client";

import { Plus } from "lucide-react";
import { selectClass } from "@/shared/components/ui/filter-popover";
import { Toolbar } from "@/shared/components/ui/toolbar";
import type { JabatanOption } from "@/features/jabatan/types";

export type EmployeeFilters = {
  role: string;
  status: string;
  jabatanId: string;
};

export function EmployeeToolbar({
  search,
  onSearchChange,
  filters,
  onFiltersChange,
  onAdd,
  jabatanOptions,
  onRefresh,
  refreshing,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  filters: EmployeeFilters;
  onFiltersChange: (value: EmployeeFilters) => void;
  onAdd: () => void;
  jabatanOptions: JabatanOption[];
  onRefresh: () => void;
  refreshing: boolean;
}) {
  return (
    <Toolbar
      actions={[{ label: "Tambah", icon: <Plus size={14} />, onClick: onAdd }]}
      filter={{
        title: "Filter Pegawai",
        active: Boolean(filters.role || filters.status || filters.jabatanId),
        onReset: () => onFiltersChange({ role: "", status: "", jabatanId: "" }),
        content: (
          <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, status: e.target.value })
                  }
                  className={`mb-3 ${selectClass}`}
                >
                  <option value="">Semua status</option>
                  <option value="ACTIVE">Aktif</option>
                  <option value="INACTIVE">Nonaktif</option>
                </select>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Role akun
                </label>
                <select
                  value={filters.role}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, role: e.target.value })
                  }
                  className={`mb-3 ${selectClass}`}
                >
                  <option value="">Semua role</option>
                  <option value="SUPERVISOR">Supervisor</option>
                  <option value="ADMIN">Admin</option>
                  <option value="PEGAWAI">Pegawai</option>
                </select>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Jabatan
                </label>
                <select
                  value={filters.jabatanId}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, jabatanId: e.target.value })
                  }
                  className={`${selectClass}`}
                >
                  <option value="">Semua jabatan</option>
                  {jabatanOptions.map((jabatan) => (
                    <option key={jabatan.id} value={String(jabatan.id)}>
                      {jabatan.name}
                    </option>
                  ))}
                </select>
          </div>
        ),
      }}
      search={{ value: search, onChange: onSearchChange, placeholder: "Cari pegawai..." }}
      refresh={{ loading: refreshing, onClick: onRefresh }}
    />
  );
}
