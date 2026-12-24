import { apiRequest } from "@/shared/api/api-client";
import type { JabatanListResponse } from "@/features/jabatan/types";
import type { DocumentType, Employee } from "@/features/employees/types";

export type SaveEmployeeResult = { data: Employee; temporaryPassword?: string | null; passwordWasGenerated?: boolean };

function toFormData(fields: Record<string, string | Blob>) {
  const body = new FormData();
  Object.entries(fields).forEach(([key, value]) => body.set(key, value));
  return body;
}

export const employeesApi = {
  jabatanList: () => apiRequest<JabatanListResponse>("/jabatan", { query: { page: 1, limit: 100 } }),
  save: (id: number | undefined, body: Record<string, unknown>) =>
    apiRequest<SaveEmployeeResult>(id ? `/users/${id}` : "/users", { method: id ? "PATCH" : "POST", body }),
  uploadPhoto: (id: number, file: File) => apiRequest(`/users/${id}/photo`, { method: "POST", body: toFormData({ file }) }),
  removePhoto: (id: number) => apiRequest(`/users/${id}/photo`, { method: "DELETE" }),
  uploadDocument: (id: number, type: DocumentType, file: File) =>
    apiRequest(`/users/${id}/documents`, { method: "POST", body: toFormData({ type, file }) }),
  removeDocument: (id: number, documentId: number) => apiRequest(`/users/${id}/documents/${documentId}`, { method: "DELETE" }),
};
