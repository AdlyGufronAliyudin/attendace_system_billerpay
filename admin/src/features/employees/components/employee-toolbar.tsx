"use client";

import { useState } from "react";
import { Filter, Plus, RefreshCw, Search, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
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
  const [filterOpen, setFilterOpen] = useState(false);
  const hasFilter = Boolean(
    filters.role || filters.status || filters.jabatanId,
  );

  return (
    <Toolbar
      left={
        <Button size="md" className="!text-[13px]" onClick={onAdd}>
          <Plus size={14} />
          Tambah
        </Button>
      }
      right={
        <>
          <div className="relative">
            <Button
              variant="secondary"
              onClick={() => setFilterOpen((value) => !value)}
              aria-expanded={filterOpen}
              aria-label="Filter pegawai"
              className="relative !h-8 !w-8 !min-h-0 !px-0"
            >
              <Filter size={14} />

              {hasFilter && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-blue-600" />
              )}
            </Button>
            {filterOpen && (
              <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-800">
                    Filter Pegawai
                  </p>
                  <button
                    onClick={() => setFilterOpen(false)}
                    aria-label="Tutup filter"
                    className=" p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X size={15} />
                  </button>
                </div>
                <label className="mb-1 block text-xs font-medium text-slate-600">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) =>
                    onFiltersChange({ ...filters, status: e.target.value })
                  }
                  className="mb-3 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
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
                  className="mb-3 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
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
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
                >
                  <option value="">Semua jabatan</option>
                  {jabatanOptions.map((jabatan) => (
                    <option key={jabatan.id} value={String(jabatan.id)}>
                      {jabatan.name}
                    </option>
                  ))}
                </select>
                <div className="mt-4 flex justify-end gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onFiltersChange({ role: "", status: "", jabatanId: "" })
                    }
                  >
                    Reset
                  </Button>
                  <Button size="sm" onClick={() => setFilterOpen(false)}>
                    Terapkan
                  </Button>
                </div>
              </div>
            )}
          </div>
          <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari pegawai..."
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 !text-xs text-slate-700 outline-none placeholder:!text-xs placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <Button
            variant="secondary"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh data"
            className="relative !h-8 !w-8 !min-h-0 !px-0"
          >
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          </Button>
        </>
      }
    />
  );
}
