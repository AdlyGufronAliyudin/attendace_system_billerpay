"use client";

import { employeesApi } from "@/features/employees/api/employees-api";
import { useEffect, useState } from "react";
import type { Employee } from "@/features/employees/types";

export function useEmployee(id: number, refreshKey = 0) {
  const validId = Number.isInteger(id) && id >= 1;
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(validId);
  const [error, setError] = useState<string | null>(validId ? null : "Tautan tidak valid.");

  useEffect(() => {
    if (!validId) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (!active) return;
      setLoading(true);
      void employeesApi.get(id)
        .then((result) => {
          if (active) { setEmployee(result); setError(null); }
        })
        .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Gagal memuat pegawai."); })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [id, validId, refreshKey]);

  return { employee: validId ? employee : null, loading: validId ? loading : false, error: validId ? error : "Tautan tidak valid." };
}
