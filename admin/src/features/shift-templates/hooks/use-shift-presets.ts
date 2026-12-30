"use client";

import { useEffect, useSyncExternalStore } from "react";
import { toErrorMessage } from "@/shared/api/api-client";
import { shiftPresetsApi } from "@/features/shift-templates/api/shift-presets-api";
import type { ShiftPreset } from "@/features/shift-templates/api/shift-presets-api";

type State = { presets: ShiftPreset[]; loading: boolean; error: string };

// Disimpan di luar komponen: form shift muncul berkali-kali (per hari, per tanggal) dan harus selalu sama.
const initial: State = { presets: [], loading: true, error: "" };
let state = initial;
const listeners = new Set<() => void>();
let requestId = 0;

function set(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

export async function reloadShiftPresets() {
  const current = ++requestId;
  set({ ...state, loading: true, error: "" });
  try {
    const body = await shiftPresetsApi.list();
    if (current === requestId) set({ presets: body.data, loading: false, error: "" });
  } catch (error) {
    if (current === requestId) set({ ...state, loading: false, error: toErrorMessage(error, "Gagal memuat preset.") });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useShiftPresets() {
  const value = useSyncExternalStore(subscribe, () => state, () => initial);
  // Muat ulang setiap kali form pertama kali tampil, agar perubahan dari pengguna lain ikut terbaca.
  useEffect(() => {
    if (listeners.size === 1) void reloadShiftPresets();
  }, []);
  return value;
}
