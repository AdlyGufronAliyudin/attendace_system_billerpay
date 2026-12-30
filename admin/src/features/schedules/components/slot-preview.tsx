"use client";

import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { useEffect, useState } from "react";
import type { DayEntry } from "@/features/schedules/types";

export function describeEntry(entry: DayEntry) {
  if (entry.leave) return entry.leave.type === "SAKIT" ? "Sakit" : entry.leave.type === "IZIN" ? "Sedang izin" : "Cuti";
  if (entry.isDayOff) return "Libur";
  if (entry.shifts.length > 0) return entry.shifts.map((shift) => `${shift.name} (${shift.startTime}-${shift.endTime})`).join(", ");
  return "Belum ada jadwal";
}

export function SlotPreview({ userId, date }: { userId: number | null; date: string }) {
  const [state, setState] = useState<{ key: string; entry: DayEntry | null; error: string } | null>(null);
  const key = userId && date ? `${userId}|${date}` : "";

  useEffect(() => {
    if (!key) return;
    let active = true;
    async function load() {
      try {
        const body = await schedulesApi.list({ startDate: date, endDate: date, userId: userId ?? undefined, limit: 1 });
        if (active) setState({ key, entry: body.data[0]?.days[0] ?? null, error: "" });
      } catch (error) {
        if (active) setState({ key, entry: null, error: error instanceof Error ? error.message : "Gagal memuat jadwal." });
      }
    }
    void load();
    return () => { active = false; };
  }, [key, userId, date]);

  if (!key) return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Pilih pegawai dan tanggal untuk melihat jadwalnya.</p>;
  if (!state || state.key !== key) return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Memuat jadwal...</p>;
  if (state.error) return <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{state.error}</p>;
  if (!state.entry) return <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Jadwal tidak ditemukan.</p>;

  const unavailable = state.entry.source === "NONE" || Boolean(state.entry.leave);
  return (
    <p className={`rounded-lg px-3 py-2 text-xs ${unavailable ? "bg-amber-50 text-amber-700" : "bg-brand-50 text-brand-700"}`}>
      <span className="font-semibold">Jadwal saat ini:</span> {describeEntry(state.entry)}
    </p>
  );
}
