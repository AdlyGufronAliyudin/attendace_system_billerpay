import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import type { AttendanceReportItem, AttendanceReportResponse } from "@/components/reports/types";

const MAX_PAGES = 5;
const CONCURRENCY = 6;

/** Seluruh absensi satu pegawai pada rentang tanggal (otomatis menelusuri halaman). */
export async function fetchUserAttendance(userId: number, startDate: string, endDate: string) {
  const rows: AttendanceReportItem[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const query = new URLSearchParams({ startDate, endDate, userId: String(userId), page: String(page), limit: "100" });
    const response = await apiFetch(`/reports/attendance?${query.toString()}`);
    if (!response.ok) throw new Error(await readError(response));
    const body = (await response.json()) as AttendanceReportResponse;
    rows.push(...body.data);
    if (page >= body.meta.totalPages) break;
  }
  return rows;
}

export function groupAttendanceByDate(items: AttendanceReportItem[]) {
  const map = new Map<string, AttendanceReportItem[]>();
  for (const item of items) map.set(item.date, [...(map.get(item.date) ?? []), item]);
  return map;
}

/** Absensi per pegawai -> per tanggal. Pegawai yang gagal dimuat bernilai `null` (status "tidak diketahui"). */
export type AttendanceByUser = Map<number, Map<string, AttendanceReportItem[]> | null>;

export async function fetchAttendanceForUsers(userIds: number[], startDate: string, endDate: string): Promise<AttendanceByUser> {
  const result: AttendanceByUser = new Map();
  let cursor = 0;

  async function worker() {
    while (cursor < userIds.length) {
      const userId = userIds[cursor];
      cursor += 1;
      try {
        result.set(userId, groupAttendanceByDate(await fetchUserAttendance(userId, startDate, endDate)));
      } catch {
        result.set(userId, null);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, userIds.length) }, worker));
  return result;
}
