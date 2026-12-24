"use client";

import { jabatanApi } from "@/features/jabatan/api/jabatan-api";
import { useEffect, useState } from "react";
import { shiftTemplatesApi } from "@/features/shift-templates/api/shift-templates-api";
import type { JabatanLite, Shift } from "@/features/shift-templates/types";

/** Data pilihan shift dan jabatan. Keduanya opsional, jadi kegagalan diabaikan. */
export function useAssignmentReferences() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);

  useEffect(() => {
    let active = true;
    shiftTemplatesApi.activeShifts()
      .then((body) => { if (active) setShifts(body.data); })
      .catch(() => undefined);
    jabatanApi.options()
      .then((items) => { if (active) setJabatan(items); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return { shifts, jabatan };
}
