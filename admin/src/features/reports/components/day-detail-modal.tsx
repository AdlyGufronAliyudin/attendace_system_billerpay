"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/shared/lib/auth";
import { readError } from "@/shared/lib/api-error";
import { formatDateID } from "@/shared/lib/dates";
import { Badge } from "@/shared/components/ui/badge";
import { Modal } from "@/shared/components/ui/modal";
import { leaveTypeLabel } from "@/features/leave-requests/types";
import type { LeaveItem, LeaveListResponse } from "@/features/leave-requests/types";
import { attendanceStatusLabel, attendanceStatusVariant, formatTimeID } from "@/features/reports/types";
import type { AttendanceReportItem, AttendanceReportResponse } from "@/features/reports/types";

type DayData = { attendances: AttendanceReportItem[]; leaves: LeaveItem[] };

export function DayDetailModal({
  date,
  userId,
  jabatanId,
  onClose,
}: {
  date: string | null;
  userId: number | null;
  jabatanId: string;
  onClose: () => void;
}) {
  const [data, setData] = useState<DayData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!date) return;
    let active = true;
    async function load(day: string) {
      setData(null);
      setError("");
      const attendanceParams = new URLSearchParams({ page: "1", limit: "100", startDate: day, endDate: day });
      const leaveParams = new URLSearchParams({ page: "1", limit: "100", startDate: day, endDate: day, status: "APPROVED" });
      if (userId) {
        attendanceParams.set("userId", String(userId));
        leaveParams.set("userId", String(userId));
      }
      if (jabatanId) attendanceParams.set("jabatanId", jabatanId);
      try {
        const [attendanceResponse, leaveResponse] = await Promise.all([
          apiFetch(`/reports/attendance?${attendanceParams.toString()}`),
          apiFetch(`/leave-requests?${leaveParams.toString()}`),
        ]);
        if (!attendanceResponse.ok) throw new Error(await readError(attendanceResponse));
        if (!leaveResponse.ok) throw new Error(await readError(leaveResponse));
        const attendanceBody = (await attendanceResponse.json()) as AttendanceReportResponse;
        const leaveBody = (await leaveResponse.json()) as LeaveListResponse;
        const leaves = jabatanId ? leaveBody.data.filter((leave) => String(leave.user.jabatan?.id ?? "") === jabatanId) : leaveBody.data;
        if (active) setData({ attendances: attendanceBody.data, leaves });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Gagal memuat detail hari.");
      }
    }
    void load(date);
    return () => {
      active = false;
    };
  }, [date, userId, jabatanId]);

  return (
    <Modal open={Boolean(date)} onClose={onClose} title={date ? formatDateID(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Detail"} description="Rincian kehadiran dan izin pada tanggal ini." width="max-w-2xl">
      {error ? (
        <p className="py-8 text-center text-sm text-red-600">{error}</p>
      ) : !data ? (
        <p className="py-8 text-center text-sm text-slate-500">Memuat detail...</p>
      ) : (
        <div className="space-y-5">
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Kehadiran ({data.attendances.length})</h3>
            {data.attendances.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">Tidak ada data kehadiran.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {data.attendances.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700">{item.user.nama}</p>
                      <p className="truncate text-xs text-slate-500">{item.shift.name} · {item.shift.startTime}–{item.shift.endTime} · masuk {formatTimeID(item.checkInAt)}{item.checkOutAt ? ` · pulang ${formatTimeID(item.checkOutAt)}` : ""}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge variant={attendanceStatusVariant[item.status]}>{attendanceStatusLabel[item.status]}</Badge>
                      <span className="w-8 text-right text-sm font-semibold tabular-nums text-slate-700">{item.score}</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">Izin & Sakit ({data.leaves.length})</h3>
            {data.leaves.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500">Tidak ada izin yang disetujui.</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {data.leaves.map((leave) => (
                  <li key={leave.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-700">{leave.user.nama}</p>
                      <p className="truncate text-xs text-slate-500">{leave.reason}</p>
                    </div>
                    <Badge variant="warning">{leaveTypeLabel[leave.type]}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Modal>
  );
}
