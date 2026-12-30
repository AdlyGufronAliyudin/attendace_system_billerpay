import { apiRequest } from "@/shared/api/api-client";
import type { OvertimeListResponse } from "@/features/overtime/types";

export type OvertimeQuery = { page: number; limit: number; search: string; status: string; startDate: string; endDate: string };
export type CreateOvertimeInput = { userId: number; date: string; startTime: string; endTime: string; reason: string };

export const overtimeApi = {
  list: (query: OvertimeQuery) => apiRequest<OvertimeListResponse>("/overtime", { query }),
  create: (body: CreateOvertimeInput) => apiRequest("/overtime", { method: "POST", body }),
  createBulk: (body: Omit<CreateOvertimeInput, "userId"> & { userIds: number[] }) => apiRequest("/overtime/bulk", { method: "POST", body }),
  cancel: (id: number) => apiRequest(`/overtime/${id}/cancel`, { method: "PATCH" }),
};
