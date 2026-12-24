import { apiRequest } from "@/shared/api/api-client";
import type { AssignmentListResponse, ShiftListResponse, TemplateListResponse } from "@/features/shift-templates/types";

export const shiftTemplatesApi = {
  activeShifts: () => apiRequest<ShiftListResponse>("/shifts", { query: { page: 1, limit: 100, status: "ACTIVE" } }),
  jabatanList: () => apiRequest<{ data: { id: number; name: string }[] }>("/jabatan", { query: { page: 1, limit: 100 } }),
  list: (params: URLSearchParams) => apiRequest<TemplateListResponse>(`/schedule-templates?${params}`),
  save: (id: number | undefined, body: unknown) =>
    apiRequest(id ? `/schedule-templates/${id}` : "/schedule-templates", { method: id ? "PATCH" : "POST", body }),
  setStatus: (id: number, isActive: boolean) => apiRequest(`/schedule-templates/${id}/status`, { method: "PATCH", body: { isActive } }),
  remove: (id: number) => apiRequest(`/schedule-templates/${id}`, { method: "DELETE" }),
  assign: (body: unknown) => apiRequest("/schedules/assignments", { method: "POST", body }),
  assignments: (params: URLSearchParams) => apiRequest<AssignmentListResponse>(`/schedules/assignments?${params}`),
  removeAssignments: (params: URLSearchParams) => apiRequest(`/schedules/assignments?${params}`, { method: "DELETE" }),
};
