"use client";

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
    shiftTemplatesApi.jabatanList()
      .then((body) => { if (active) setJabatan(body.data.map(({ id, name }) => ({ id, name }))); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return { shifts, jabatan };
}
