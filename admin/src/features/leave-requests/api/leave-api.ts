import { apiRequest } from "@/shared/api/api-client";
import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";
import type { LeaveDecision, LeaveListResponse } from "@/features/leave-requests/types";

export type LeaveQuery = { page: number; limit: number; search: string; type: string; status: string; startDate?: string; endDate?: string };

export const leaveApi = {
  list: (query: LeaveQuery) => apiRequest<LeaveListResponse>("/leave-requests", { query }),
  review: (id: number, decision: LeaveDecision, note: string | null) =>
    apiRequest(`/leave-requests/${id}/review`, { method: "PATCH", body: { decision, note } }),
  async attachment(id: number) {
    const response = await apiFetch(`/leave-requests/${id}/attachment`);
    if (!response.ok) throw new Error(await readError(response));
    return response.blob();
  },
};
