"use client";

import { jabatanApi } from "@/features/jabatan/api/jabatan-api";
import { useEffect, useState } from "react";
import type { JabatanOption } from "@/features/jabatan/types";

export function useJabatanOptions() {
  const [options, setOptions] = useState<JabatanOption[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const items = await jabatanApi.options();
        if (active) setOptions(items);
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
