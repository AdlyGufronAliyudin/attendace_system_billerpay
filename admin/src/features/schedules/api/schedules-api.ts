import { apiRequest } from "@/shared/api/api-client";
import type { AttendanceReportResponse } from "@/features/reports/types";
import type { ScheduleResponse, SwapListResponse } from "@/features/schedules/types";

export type ScheduleQuery = { startDate: string; endDate: string; userId?: number; page?: number; limit?: number; search?: string; jabatanId?: string };
export type SwapInput = { userAId: number; dateA: string; userBId: number; dateB: string; note: string | null };
export type AttendanceQuery = { startDate: string; endDate: string; userId: number; page: number; limit: number; status?: string };

export const schedulesApi = {
  list: (query: ScheduleQuery) => apiRequest<ScheduleResponse>("/schedules", { query }),
  bulkAssign: (body: { userId: number; slots: unknown[] }) => apiRequest("/schedules/assignments/bulk", { method: "POST", body }),
  resetAssignment: (userId: number, date: string) => apiRequest("/schedules/assignments", { method: "DELETE", query: { userId, date } }),
  listSwaps: (query: { page: number; limit: number; search: string }) => apiRequest<SwapListResponse>("/schedules/swaps", { query }),
  swap: (body: SwapInput) => apiRequest("/schedules/swaps", { method: "POST", body }),
  attendance: (query: AttendanceQuery) => apiRequest<AttendanceReportResponse>("/reports/attendance", { query }),
};
