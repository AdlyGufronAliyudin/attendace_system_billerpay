import { apiBlob, apiRequest } from "@/shared/api/api-client";
import type { LeaveDecision, LeaveListResponse } from "@/features/leave-requests/types";

export type LeaveQuery = { page: number; limit: number; search: string; type: string; status: string; startDate?: string; endDate?: string };

export const leaveApi = {
  list: (query: LeaveQuery) => apiRequest<LeaveListResponse>("/leave-requests", { query }),
  review: (id: number, decision: LeaveDecision, note: string | null) =>
    apiRequest(`/leave-requests/${id}/review`, { method: "PATCH", body: { decision, note } }),
  attachment: (id: number) => apiBlob(`/leave-requests/${id}/attachment`),
};
