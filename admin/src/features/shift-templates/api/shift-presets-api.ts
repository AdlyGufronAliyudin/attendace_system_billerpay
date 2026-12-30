import { apiRequest } from "@/shared/api/api-client";

export type ShiftPreset = { id: number; name: string; startTime: string; endTime: string; color: string; lateToleranceMinutes: number };
export type ShiftPresetInput = Omit<ShiftPreset, "id">;

export const shiftPresetsApi = {
  list: () => apiRequest<{ data: ShiftPreset[] }>("/shift-presets"),
  save: (id: number | undefined, body: ShiftPresetInput) => apiRequest(id ? `/shift-presets/${id}` : "/shift-presets", { method: id ? "PATCH" : "POST", body }),
  remove: (id: number) => apiRequest(`/shift-presets/${id}`, { method: "DELETE" }),
};
