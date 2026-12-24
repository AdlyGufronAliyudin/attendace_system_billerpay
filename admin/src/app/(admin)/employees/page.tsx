"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";
import { Button } from "@/shared/components/ui/button";
import { Modal } from "@/shared/components/ui/modal";
import { Pagination } from "@/shared/components/ui/pagination";
import { EmployeeToolbar } from "@/features/employees/components/employee-toolbar";
import type { EmployeeFilters } from "@/features/employees/components/employee-toolbar";
import { EmployeeTable } from "@/features/employees/components/employee-table";
import { EmployeeDetailModal } from "@/features/employees/components/employee-detail-modal";
import { EmployeeFormModal } from "@/features/employees/components/employee-form-modal";
import type { JabatanListResponse, JabatanOption } from "@/features/jabatan/types";
import type { Employee, EmployeeListResponse } from "@/features/employees/types";
import { useToast } from "@/shared/providers/toast-provider";

type Popup =
  | { mode: "detail"; id: number }
  | { mode: "edit"; id: number; fromDetail: boolean }
  | { mode: "new" };

export default function EmployeesPage() {
  const [popup, setPopup] = useState<Popup | null>(null);
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filters, setFilters] = useState<EmployeeFilters>({ role: "", status: "", jabatanId: "" });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [statusTarget, setStatusTarget] = useState<Employee | null>(null);
  const [saving, setSaving] = useState(false);
  const [jabatanOptions, setJabatanOptions] = useState<JabatanOption[]>([]);

  useEffect(() => {
    let active = true;
    void apiFetch("/jabatan?page=1&limit=100")
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        const result = (await response.json()) as JabatanListResponse;
        if (active) setJabatanOptions(result.data.map((item) => ({ id: item.id, name: item.name })));
      })
      .catch(() => { if (active) setJabatanOptions([]); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const loadEmployees = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (filters.role) params.set("role", filters.role);
    if (filters.status) params.set("status", filters.status);
    if (filters.jabatanId) params.set("jabatanId", filters.jabatanId);

    try {
      const response = await apiFetch(`/users?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const result = (await response.json()) as EmployeeListResponse;
      setEmployees(result.data);
      setTotal(result.meta.total);
      setTotalPages(result.meta.totalPages);
    } catch (error) {
      toast({ type: "error", title: "Gagal memuat pegawai", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, limit, debouncedSearch, filters, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadEmployees();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadEmployees, refreshKey]);

  const currentPage = Math.max(1, Math.min(page, totalPages || 1));

  async function handleToggleStatus() {
    if (!statusTarget) return;
    setSaving(true);
    try {
      const response = await apiFetch(`/users/${statusTarget.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !statusTarget.isActive }),
      });
      if (!response.ok) throw new Error(await readError(response));
      toast({ type: "success", title: statusTarget.isActive ? "Akun dinonaktifkan" : "Akun diaktifkan" });
      setRefreshKey((value) => value + 1);
    } catch (error) {
      toast({ type: "error", title: "Gagal mengubah status", description: error instanceof Error ? error.message : "Silakan coba kembali." });
    } finally {
      setStatusTarget(null);
      setSaving(false);
    }
  }

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <EmployeeToolbar
          search={search}
          onSearchChange={setSearch}
          filters={filters}
          onFiltersChange={(value) => { setFilters(value); setPage(1); }}
          onAdd={() => setPopup({ mode: "new" })}
          jabatanOptions={jabatanOptions}
          onRefresh={() => { setRefreshing(true); setRefreshKey((value) => value + 1); }}
          refreshing={refreshing}
        />
      </div>

      <div className="min-h-0 flex-1">
        <EmployeeTable
          employees={employees}
          loading={loading}
          page={currentPage}
          limit={limit}
          onDetail={(employee) => setPopup({ mode: "detail", id: employee.id })}
          onEdit={(employee) => setPopup({ mode: "edit", id: employee.id, fromDetail: false })}
          onToggleStatus={setStatusTarget}
        />
      </div>

      <div className="shrink-0">
        <Pagination
          itemLabel="pegawai"
          page={currentPage}
          totalPages={Math.max(totalPages, 1)}
          total={total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(value) => { setLimit(value); setPage(1); }}
        />
      </div>

      {popup?.mode === "detail" && (
        <EmployeeDetailModal
          employeeId={popup.id}
          refreshKey={refreshKey}
          onClose={() => setPopup(null)}
          onEdit={() => setPopup({ mode: "edit", id: popup.id, fromDetail: true })}
          onToggleStatus={setStatusTarget}
        />
      )}

      {(popup?.mode === "new" || popup?.mode === "edit") && (
        <EmployeeFormModal
          employeeId={popup.mode === "edit" ? popup.id : undefined}
          onClose={() => {
            setPopup(popup.mode === "edit" && popup.fromDetail ? { mode: "detail", id: popup.id } : null);
            setRefreshKey((value) => value + 1);
          }}
          onSaved={(id) => {
            setPopup({ mode: "detail", id });
            setRefreshKey((value) => value + 1);
          }}
        />
      )}

      <Modal open={Boolean(statusTarget)} onClose={() => !saving && setStatusTarget(null)} title={statusTarget?.isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"} description="Konfirmasi perubahan status akun." closeDisabled={saving}>
        {statusTarget && (
          <div className="space-y-5">
            <p className="text-sm text-slate-600">Apakah kamu yakin ingin {statusTarget.isActive ? "menonaktifkan" : "mengaktifkan"} akun <strong>{statusTarget.nama}</strong>?</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setStatusTarget(null)} disabled={saving}>Batal</Button>
              <Button variant={statusTarget.isActive ? "danger" : "primary"} onClick={() => void handleToggleStatus()} loading={saving}>{statusTarget.isActive ? "Nonaktifkan" : "Aktifkan"}</Button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
