"use client";

import { useDayActions } from "@/features/schedules/hooks/use-day-actions";
import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { apiRequest } from "@/shared/api/api-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { todayISO } from "@/shared/lib/dates";
import { useToast } from "@/shared/providers/toast-provider";
import type { DayEntry, EmployeeLite } from "@/features/schedules/types";
import type { AttendanceReportItem, LeaderboardResponse } from "@/features/reports/types";
import { computeMonthStats } from "@/features/schedules/utils/user-month-stats";
import { fetchUserAttendance } from "@/features/schedules/api/attendance-api";
import { datesOfMonth, monthGrid, parseMonthParam } from "@/features/schedules/utils/month-grid";
import { toErrorMessage } from "@/shared/api/api-client";

const BACK_HREF = "/schedule_overview";
type Score = { rank: number; totalScore: number } | null;

async function fetchScore(userId: number, startDate: string, endDate: string): Promise<Score> {
  const body = await apiRequest<LeaderboardResponse>("/reports/leaderboard", { query: { startDate, endDate, userId, page: 1, limit: 1 } });
  const row = body.data[0];
  return row ? { rank: row.rank, totalScore: row.totalScore } : null;
}

export function useUserSchedule() {
  const router = useRouter();
  const params = useParams<{ userId: string }>();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const userId = Number(params.userId);

  const [today] = useState(() => todayISO());
  const [month, setMonthState] = useState(() => parseMonthParam(searchParams.get("month"), today.slice(0, 7)));
  const [user, setUser] = useState<(EmployeeLite & { role: string }) | null>(null);
  const [photoKey, setPhotoKey] = useState<string | null>(null);
  const [entries, setEntries] = useState<DayEntry[]>([]);
  const [attendances, setAttendances] = useState<AttendanceReportItem[]>([]);
  const [attendanceKnown, setAttendanceKnown] = useState(true);
  const [score, setScore] = useState<Score>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const { dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay: openDayFor } = useDayActions();
  const [manualOpen, setManualOpen] = useState(false);

  const refresh = () => setRefreshKey((value) => value + 1);
  // Disimpan saat halaman dibuka, karena ganti bulan menimpa query URL.
  const [from] = useState(() => searchParams.get("from"));
  const backHref = from?.includes("view=week") ? `${BACK_HREF}?${from}` : `${BACK_HREF}?month=${month}`;

  const changeMonth = useCallback((next: string) => {
    setMonthState(next);
    window.history.replaceState(null, "", `?month=${next}`);
  }, []);

  // Foto profil: respons jadwal tidak memuat photoKey, jadi diambil dari data pegawai.
  useEffect(() => {
    if (!Number.isInteger(userId) || userId < 1) return;
    let active = true;
    void apiRequest<{ photoKey?: string | null }>(`/users/${userId}`)
      .then((body) => { if (active) setPhotoKey(body.photoKey ?? null); })
      .catch(() => undefined);
    return () => { active = false; };
  }, [userId]);

  const load = useCallback(async () => {
    if (!Number.isInteger(userId) || userId < 1) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    const current = ++requestId.current;
    setLoading(true);
    const grid = monthGrid(month);
        const days = datesOfMonth(month);
    const [from, to] = [days[0], days[days.length - 1]];
    // Absensi & skor bersifat pelengkap: kegagalannya tidak boleh menggagalkan kalender.
    const extras = Promise.all([
      fetchUserAttendance(userId, from, to).catch(() => null),
      fetchScore(userId, from, to).catch(() => null),
    ]);
    try {
      const body = await schedulesApi.list({ startDate: grid[0], endDate: grid[grid.length - 1], userId, page: 1, limit: 1 });
      const [attendanceRows, scoreRow] = await extras;
      if (current !== requestId.current) return;
      setAttendances(attendanceRows ?? []);
      setAttendanceKnown(attendanceRows !== null);
      setScore(scoreRow);
      if (!attendanceRows) toast({ type: "error", title: "Absensi tidak dapat dimuat", description: "Validasi kehadiran dan ringkasan mungkin belum lengkap." });
      const row = body.data[0];
      if (!row) {
        setNotFound(true);
        setEntries([]);
        return;
      }
      setNotFound(false);
      setUser(row.user);
      setEntries(row.days);
    } catch (error) {
      if (current === requestId.current) toast({ type: "error", title: "Gagal memuat jadwal", description: toErrorMessage(error, "Periksa koneksi API.") });
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [userId, month, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openDay(entry: DayEntry) {
    if (user) openDayFor(user, entry);
  }

  // Tombol toolbar: pegawai terkunci (fixedUser), tanggal bebas dipilih di modal.
  function openOvertimeForUser() {
    setOvertimePrefill(null);
    setOvertimeFormOpen(true);
  }

  const stats = useMemo(() => computeMonthStats(entries, attendances, month, { today, attendanceKnown }), [entries, attendances, month, today, attendanceKnown]);

  return { router, today, month, user, photoKey, entries, attendances, attendanceKnown, score, loading, notFound, dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay, manualOpen, setManualOpen, refresh, backHref, changeMonth, openOvertimeForUser, stats };
}
