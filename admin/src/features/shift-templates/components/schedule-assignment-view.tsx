"use client";

import { AssignmentTable } from "@/features/shift-templates/components/assignment-table";
import { useAssignmentReferences } from "@/features/shift-templates/hooks/use-assignment-references";

export function ScheduleAssignmentView() {
  const { shifts, jabatan } = useAssignmentReferences();

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="min-h-0 flex-1">
        <AssignmentTable shifts={shifts} jabatan={jabatan} />
      </div>
    </section>
  );
}
