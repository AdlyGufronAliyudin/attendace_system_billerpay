"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/shared/lib/auth";
import type { JabatanListResponse, JabatanOption } from "@/features/jabatan/types";

export function useJabatanOptions() {
  const [options, setOptions] = useState<JabatanOption[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await apiFetch("/jabatan?page=1&limit=100");
        if (!response.ok) return;
        const body = (await response.json()) as JabatanListResponse;
        if (active) setOptions(body.data.map((item) => ({ id: item.id, name: item.name })));
      } catch {
        if (active) setOptions([]);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return options;
}
