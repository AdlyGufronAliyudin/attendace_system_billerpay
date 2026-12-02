"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/auth";
import { AssignmentTable } from "@/components/shift-schedule/assignment-table";
import type { JabatanLite, Shift, ShiftListResponse } from "@/components/shift-schedule/types";

export default function ScheduleAssignmentPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);

  const loadReferences = useCallback(async () => {
    try {
      const [shiftResponse, jabatanResponse] = await Promise.all([
        apiFetch("/shifts?page=1&limit=100&status=ACTIVE"),
        apiFetch("/jabatan?page=1&limit=100"),
      ]);
      if (shiftResponse.ok) setShifts(((await shiftResponse.json()) as ShiftListResponse).data);
      if (jabatanResponse.ok) {
        const body = (await jabatanResponse.json()) as { data: { id: number; name: string }[] };
        setJabatan(body.data.map((item) => ({ id: item.id, name: item.name })));
      }
    } catch {
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadReferences();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadReferences]);

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="min-h-0 flex-1">
        <AssignmentTable shifts={shifts} jabatan={jabatan} />
      </div>
    </section>
  );
}
