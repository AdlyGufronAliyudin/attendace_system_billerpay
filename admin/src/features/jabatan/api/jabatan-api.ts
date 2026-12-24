import { apiRequest } from "@/shared/api/api-client";
import type { Jabatan, JabatanListResponse } from "@/features/jabatan/types";

export const jabatanApi = {
  list: (params: URLSearchParams) => apiRequest<JabatanListResponse>(`/jabatan?${params}`),
  /** Daftar untuk pilihan dropdown. */
  async options() {
    const body = await apiRequest<JabatanListResponse>("/jabatan", { query: { page: 1, limit: 100 } });
    return body.data.map(({ id, name }) => ({ id, name }));
  },
  save: (id: number | undefined, body: { name: string; description: string | null }) =>
    apiRequest<{ data: Jabatan }>(id ? `/jabatan/${id}` : "/jabatan", { method: id ? "PATCH" : "POST", body }),
  remove: (id: number) => apiRequest(`/jabatan/${id}`, { method: "DELETE" }),
};
