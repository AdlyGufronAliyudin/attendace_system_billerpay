"use client";

import { RequiredMark } from "@/shared/components/ui/required-mark";

import { employeesApi } from "@/features/employees/api/employees-api";
import { useEffect, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";
import type { EmployeeLite } from "@/features/schedules/types";

export function EmployeeSelect({
  label,
  required = false,
  selected,
  onChange,
  multiple = false,
  disabled = false,
}: {
  label: string;
  required?: boolean;
  selected: EmployeeLite[];
  onChange: (value: EmployeeLite[]) => void;
  multiple?: boolean;
  disabled?: boolean;
}) {
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<EmployeeLite[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  useEffect(() => {
    const current = ++requestId.current;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: "1", limit: "20", role: "PEGAWAI", status: "ACTIVE" });
      if (search.trim()) params.set("search", search.trim());
      try {
        const body = await employeesApi.search(params);
        if (current === requestId.current) setResults(body.data);
      } catch (cause) {
        if (current === requestId.current) setError(cause instanceof Error ? cause.message : "Gagal memuat pegawai.");
      } finally {
        if (current === requestId.current) setLoading(false);
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  function toggle(employee: EmployeeLite) {
    const exists = selected.some((item) => item.id === employee.id);
    if (!multiple) {
      onChange(exists ? [] : [employee]);
      return;
    }
    onChange(exists ? selected.filter((item) => item.id !== employee.id) : [...selected, employee]);
  }

  return (
    <div className="space-y-2 text-xs font-medium text-slate-600">
      <span className="block">{label}{required && <RequiredMark />}</span>
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((employee) => (
            <span key={employee.id} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-2.5 pr-1.5 text-sm font-medium text-brand-700">
              {employee.nama}
              {!disabled && (
                <button type="button" onClick={() => onChange(selected.filter((item) => item.id !== employee.id))} aria-label={`Hapus ${employee.nama}`} className="rounded-full p-0.5 hover:bg-brand-100"><X size={12} /></button>
              )}
            </span>
          ))}
        </div>
      )}
      {!disabled && (
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="relative border-b border-slate-100">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama atau ID pegawai..." className="h-9 w-full rounded-t-lg bg-transparent pl-8 pr-3 text-sm font-normal text-slate-700 outline-none placeholder:text-slate-500" />
          </div>
          <ul className="max-h-40 overflow-y-auto text-sm font-normal">
            {error ? (
              <li className="px-3 py-3 text-xs font-normal text-red-600">{error}</li>
            ) : results.length === 0 ? (
              <li className="px-3 py-3 text-xs font-normal text-slate-500">{loading ? "Memuat..." : "Pegawai tidak ditemukan."}</li>
            ) : (
              results.map((employee) => {
                const active = selected.some((item) => item.id === employee.id);
                return (
                  <li key={employee.id}>
                    <button type="button" onClick={() => toggle(employee)} className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm font-normal hover:bg-slate-50 ${active ? "bg-brand-50/50" : ""}`}>
                      <span className="min-w-0">
                        <span className="block truncate text-slate-800">{employee.nama}</span>
                        <span className="block truncate text-xs text-slate-500">{employee.employeeCode}{employee.jabatan ? ` · ${employee.jabatan.name}` : ""}</span>
                      </span>
                      {active && <Check size={15} className="shrink-0 text-brand-600" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
