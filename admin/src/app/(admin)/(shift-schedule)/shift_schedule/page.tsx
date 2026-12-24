"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/shared/lib/auth";
import { TemplateTab } from "@/features/shift-templates/components/template-tab";
import type { JabatanLite } from "@/features/shift-templates/types";

export default function ShiftSchedulePage() {
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);

  useEffect(() => {
    let active = true;
    async function loadJabatan() {
      try {
        const response = await apiFetch("/jabatan?page=1&limit=100");
        if (!response.ok) return;
        const body = (await response.json()) as { data: { id: number; name: string }[] };
        if (active) setJabatan(body.data.map((item) => ({ id: item.id, name: item.name })));
      } catch {
      }
    }
    void loadJabatan();
    return () => { active = false; };
  }, []);

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="min-h-0 flex-1">
        <TemplateTab jabatan={jabatan} />
      </div>
    </section>
  );
}
