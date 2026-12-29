"use client";

import { useJabatanOptions } from "@/features/reports/hooks/use-jabatan-options";
import { TemplateTab } from "@/features/shift-templates/components/template-tab";

export function ShiftScheduleView() {
  const jabatan = useJabatanOptions();

  return (
    <section className="flex h-(--page-height) min-h-[360px] flex-col gap-4">
      <TemplateTab jabatan={jabatan} />
    </section>
  );
}
