"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { addDays, formatDateTimeID, parseISODate } from "@/lib/dates";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/ui/data-table";
import type { DataTableColumn } from "@/components/ui/data-table";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { FilterPopover, fieldLabelClass, selectClass } from "@/components/reports/filter-popover";
import { PeriodFilter, currentMonthRange } from "@/components/reports/period-filter";
import { SearchInput } from "@/components/reports/search-input";
import { useDebouncedValue } from "@/components/reports/use-debounced-search";
import { auditActionLabel, describeAudit, roleLabel, roleVariant } from "@/components/reports/types";
import type { AuditLogItem, AuditLogResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

const roleTabs = [
  { value: "", label: "Semua" },
  { value: "SUPERVISOR", label: "Supervisor" },
  { value: "ADMIN", label: "Admin" },
  { value: "PEGAWAI", label: "Pegawai" },
];

export default function AuditLogsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<AuditLogItem[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [range, setRange] = useState(currentMonthRange);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const debouncedSearch = useDebouncedValue(search, () => setPage(1));

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      from: parseISODate(range.startDate).toISOString(),
      to: addDays(parseISODate(range.endDate), 1).toISOString(),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (role) params.set("role", role);
    if (action) params.set("action", action);
    try {
      const response = await apiFetch(`/reports/audit-logs?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as AuditLogResponse;
      setItems(body.data);
      setMeta(body.meta);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat riwayat aktivitas", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [page, limit, range, debouncedSearch, role, action, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const columns: DataTableColumn<AuditLogItem>[] = [
    { key: "no", header: "No", className: "w-[5%]", render: (_row, index) => (meta.page - 1) * meta.limit + index + 1 },
    { key: "time", header: "Waktu", className: "w-[16%]", render: (row) => <span className="text-slate-600">{formatDateTimeID(row.createdAt)}</span> },
    { key: "actor", header: "Pelaku", className: "w-[20%]", render: (row) => <div className="flex items-center gap-2"><p className="min-w-0 truncate font-medium text-slate-700">{row.actorName}</p><Badge variant={roleVariant[row.actorRole]}>{roleLabel[row.actorRole]}</Badge></div> },
    { key: "activity", header: "Aktivitas", className: "w-[25%]", render: (row) => <span className="text-slate-700">{describeAudit(row)}</span> },
    { key: "endpoint", header: "Endpoint", className: "w-[20%]", render: (row) => <span className="font-mono text-[11px] text-slate-500">{row.method} {row.path}</span> },
    { key: "ip", header: "IP", className: "w-[9%]", render: (row) => <span className="text-slate-500">{row.ipAddress ?? "-"}</span> },
    { key: "status", header: "Hasil", className: "w-[5%]", render: (row) => <Badge variant={row.statusCode < 400 ? "success" : "danger"}>{row.statusCode}</Badge> },
  ];

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                {roleTabs.map((tab) => (
                  <button key={tab.label} type="button" onClick={() => { setRole(tab.value); setPage(1); }} aria-pressed={role === tab.value} className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${role === tab.value ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{tab.label}</button>
                ))}
              </div>
              <PeriodFilter value={range} onChange={(value) => { setRange(value); setPage(1); }} />
            </div>
          }
          right={
            <>
              <FilterPopover title="Filter Aktivitas" active={Boolean(action)} onReset={() => { setAction(""); setPage(1); }}>
                <div>
                  <label className={fieldLabelClass}>Jenis aktivitas</label>
                  <select value={action} onChange={(event) => { setAction(event.target.value); setPage(1); }} aria-label="Filter aktivitas" className={selectClass}>
                    <option value="">Semua aktivitas</option>
                    {Object.entries(auditActionLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </div>
              </FilterPopover>
              <SearchInput value={search} onChange={setSearch} placeholder="Cari pelaku atau modul..." />
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>
      <div className="min-h-0 flex-1">
        <DataTable columns={columns} rows={items} rowKey={(row) => row.id} loading={loading} loadingMessage="Memuat riwayat aktivitas..." emptyMessage="Belum ada aktivitas pada periode ini." />
      </div>
      <div className="shrink-0">
        <Pagination itemLabel="aktivitas" page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={limit} onPageChange={setPage} onLimitChange={(value) => { setLimit(value); setPage(1); }} />
      </div>
    </section>
  );
}
