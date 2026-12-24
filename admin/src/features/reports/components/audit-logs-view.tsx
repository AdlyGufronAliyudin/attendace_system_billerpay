"use client";

import { formatDateTimeID } from "@/shared/lib/dates";
import { Badge } from "@/shared/components/ui/badge";
import type { DataTableColumn } from "@/shared/components/ui/data-table";
import { FilterPopover, fieldLabelClass, selectClass } from "@/shared/components/ui/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/shared/components/ui/period-filter";
import { SearchInput } from "@/shared/components/ui/search-input";
import { auditActionLabel, describeAudit, roleLabel, roleVariant } from "@/features/reports/types";
import type { AuditLogItem } from "@/features/reports/types";
import { ListPage } from "@/shared/components/ui/list-page";
import { RefreshButton } from "@/shared/components/ui/refresh-button";
import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { reportsApi } from "@/features/reports/api/reports-api";

const roleTabs = [
  { value: "", label: "Semua" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "ADMIN", label: "Admin" },
  { value: "PEGAWAI", label: "Pegawai" },
];

export function AuditLogsView() {
  const list = usePaginatedList(reportsApi.auditLogs, () => ({ ...currentMonthRange(), role: "", action: "" }), "Gagal memuat riwayat aktivitas");

  const columns: DataTableColumn<AuditLogItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => list.offset + index + 1 },
    { key: "time", header: "Waktu", className: "w-[16%]", render: (row) => <span className="text-slate-600">{formatDateTimeID(row.createdAt)}</span> },
    { key: "actor", header: "Pelaku", className: "w-[20%]", render: (row) => <div className="flex items-center gap-2"><p className="min-w-0 truncate font-medium text-slate-700">{row.actorName}</p><Badge variant={roleVariant[row.actorRole]}>{roleLabel[row.actorRole]}</Badge></div> },
    { key: "activity", header: "Aktivitas", className: "w-[25%]", render: (row) => <span className="text-slate-700">{describeAudit(row)}</span> },
    { key: "endpoint", header: "Endpoint", className: "w-[20%]", render: (row) => <span className="font-mono text-[11px] text-slate-500">{row.method} {row.path}</span> },
    { key: "ip", header: "IP", className: "w-[9%]", render: (row) => <span className="text-slate-500">{row.ipAddress ?? "-"}</span> },
    { key: "status", header: "Hasil", className: "w-[5%]", render: (row) => <Badge variant={row.statusCode < 400 ? "success" : "danger"}>{row.statusCode}</Badge> },
  ];

  return (
    <ListPage
      list={list}
      columns={columns}
      rowKey={(row) => row.id}
      itemLabel="aktivitas"
      loadingMessage="Memuat riwayat aktivitas..."
      emptyMessage="Belum ada aktivitas pada periode ini."
      toolbarLeft={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                {roleTabs.map((tab) => (
                  <button key={tab.label} type="button" onClick={() => list.updateFilters({ role: tab.value })} aria-pressed={list.filters.role === tab.value} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${list.filters.role === tab.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>
                ))}
              </div>
              <PeriodFilter value={list.filters} onChange={({ startDate, endDate }) => list.updateFilters({ startDate, endDate })} />
            </div>
          }
      toolbarRight={
            <>
              <FilterPopover title="Filter Aktivitas" active={Boolean(list.filters.action)} onReset={() => list.updateFilters({ action: "" })}>
                <div>
                  <label className={fieldLabelClass}>Jenis aktivitas</label>
                  <select value={list.filters.action} onChange={(event) => list.updateFilters({ action: event.target.value })} aria-label="Filter aktivitas" className={selectClass}>
                    <option value="">Semua aktivitas</option>
                    {Object.entries(auditActionLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
              </FilterPopover>
              <SearchInput value={list.search} onChange={list.setSearch} placeholder="Cari pelaku atau modul..." />
              <RefreshButton loading={list.loading} onClick={list.reload} />
            </>
          }
    />
  );
}
