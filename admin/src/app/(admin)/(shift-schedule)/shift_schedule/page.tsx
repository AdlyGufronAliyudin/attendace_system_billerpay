"use client";

import { jabatanApi } from "@/features/jabatan/api/jabatan-api";
import { useEffect, useState } from "react";
import { TemplateTab } from "@/features/shift-templates/components/template-tab";
import type { JabatanLite } from "@/features/shift-templates/types";

export default function ShiftSchedulePage() {
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);

  useEffect(() => {
    let active = true;
    async function loadJabatan() {
      try {
        const items = await jabatanApi.options();
        if (active) setJabatan(items);
      } catch {
      }
    }
    void loadJabatan();
    return () => { active = false; };
  }, []);

  return (
    <section className="flex h-(--page-height) min-h-[360px] flex-col gap-4">
      <div className="min-h-0 flex-1">
        <TemplateTab jabatan={jabatan} />
      </div>
    </section>
  );
}
