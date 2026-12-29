import { apiRequest } from "@/shared/api/api-client";
import type { AssignmentListResponse, ShiftListResponse, TemplateListResponse } from "@/features/shift-templates/types";

export type AssignmentQuery = { page: number; limit: number; search: string; jabatanId: string; startDate: string; endDate: string };

export const shiftTemplatesApi = {
  activeShifts: () => apiRequest<ShiftListResponse>("/shifts", { query: { page: 1, limit: 100, status: "ACTIVE" } }),
  list: (params: URLSearchParams) => apiRequest<TemplateListResponse>(`/schedule-templates?${params}`),
  save: (id: number | undefined, body: unknown) =>
    apiRequest(id ? `/schedule-templates/${id}` : "/schedule-templates", { method: id ? "PATCH" : "POST", body }),
  setStatus: (id: number, isActive: boolean) => apiRequest(`/schedule-templates/${id}/status`, { method: "PATCH", body: { isActive } }),
  remove: (id: number) => apiRequest(`/schedule-templates/${id}`, { method: "DELETE" }),
  assign: (body: unknown) => apiRequest("/schedules/assignments", { method: "POST", body }),
  assignments: (query: AssignmentQuery) => apiRequest<AssignmentListResponse>("/schedules/assignments", { query }),
  removeAssignments: (params: URLSearchParams) => apiRequest(`/schedules/assignments?${params}`, { method: "DELETE" }),
};
