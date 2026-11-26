"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import type { Employee } from "./types";

export function useEmployee(id: number, refreshKey = 0) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!Number.isInteger(id) || id < 1) {
      setError("Tautan tidak valid.");
      setLoading(false);
      return;
    }
    setLoading(true);
    void apiFetch(`/users/${id}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(await readError(response));
        const result = (await response.json()) as Employee;
        if (active) { setEmployee(result); setError(null); }
      })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Gagal memuat pegawai."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, refreshKey]);

  return { employee, loading, error };
}
