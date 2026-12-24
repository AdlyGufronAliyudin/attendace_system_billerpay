"use client";

import { usePaginatedList } from "@/shared/hooks/use-paginated-list";
import { overtimeApi } from "@/features/overtime/api/overtime-api";

export function useOvertimeList() {
  return usePaginatedList(overtimeApi.list, { status: "", startDate: "", endDate: "" }, "Gagal memuat data lembur");
}
