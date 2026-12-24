"use client";

import { useDayActions } from "@/features/schedules/hooks/use-day-actions";
import { schedulesApi } from "@/features/schedules/api/schedules-api";
import { apiRequest } from "@/shared/api/api-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { addDays, eachISODate, parseISODate, startOfWeek, toISODate, todayISO } from "@/shared/lib/dates";
import { useToast } from "@/shared/providers/toast-provider";
import type { EmployeeLite, ScheduleRow } from "@/features/schedules/types";
import type { JabatanLite } from "@/features/shift-templates/types";
import { fetchAttendanceForUsers } from "@/features/schedules/api/attendance-api";
import type { AttendanceByUser } from "@/features/schedules/api/attendance-api";
import { datesOfMonth, parseMonthParam } from "@/features/schedules/utils/month-grid";
import type { TableMode } from "@/features/schedules/components/overview-schedule-table";
import { toErrorMessage } from "@/shared/api/api-client";


const mondayOf = (dateString: string) => toISODate(startOfWeek(parseISODate(dateString)));

function parseDateParam(value: string | null, fallback: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && toISODate(parseISODate(value)) === value ? value : fallback;
}

export function useScheduleOverview() {
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [today] = useState(() => todayISO());

  // Tampilan utama = satu bulan penuh. "Per minggu" adalah opsi di dropdown Filter.
  const [viewMode, setViewMode] = useState<TableMode>(() => (searchParams.get("view") === "week" ? "week" : "month"));
  const [selectedDate, setSelectedDate] = useState(() => parseDateParam(searchParams.get("date"), today));
  const [month, setMonth] = useState(() => parseMonthParam(searchParams.get("month"), today.slice(0, 7)));

  const initialWeekStart = useMemo(() => mondayOf(today), [today]);
  const weekStart = useMemo(() => mondayOf(selectedDate), [selectedDate]);
  const canGoBack = weekStart !== initialWeekStart;

  const dates = useMemo(
    () => (viewMode === "week" ? eachISODate(parseISODate(weekStart), addDays(parseISODate(weekStart), 6)) : datesOfMonth(month)),
    [viewMode, weekStart, month],
  );
  const rangeStart = dates[0];
  const rangeEnd = dates[dates.length - 1];

  const nextWeek = useCallback(() => setSelectedDate((current) => toISODate(addDays(parseISODate(current), 7))), []);
  const previousWeek = useCallback(() => setSelectedDate((current) => toISODate(addDays(parseISODate(current), -7))), []);

  const [filterOpen, setFilterOpen] = useState(false);
  const [jabatanId, setJabatanId] = useState("");
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);
  const hasFilter = viewMode !== "month" || month !== today.slice(0, 7) || Boolean(jabatanId);

  const [rows, setRows] = useState<ScheduleRow[]>([]);
  const [meta, setMeta] = useState({ total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const { dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, setShiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay } = useDayActions();

  function resetFilters() {
    setViewMode("month");
    setSelectedDate(today);
    setMonth(today.slice(0, 7));
    setJabatanId("");
    setPage(1);
  }

  function changeViewMode(next: TableMode) {
    if (next === viewMode) return;
    if (next === "month") setMonth(selectedDate.slice(0, 7));
    else setSelectedDate(month === today.slice(0, 7) ? today : `${month}-01`);
    setViewMode(next);
  }

  // Simpan tampilan di URL agar tombol kembali dari halaman detail membawa pengguna ke tampilan yang sama.
  const indexQuery = useMemo(() => {
    const query = new URLSearchParams();
    if (viewMode === "week") {
      query.set("view", "week");
      if (selectedDate !== today) query.set("date", selectedDate);
    } else if (month !== today.slice(0, 7)) {
      query.set("month", month);
    }
    return query.toString();
  }, [viewMode, month, selectedDate, today]);

  useEffect(() => {
    window.history.replaceState(null, "", indexQuery ? `${window.location.pathname}?${indexQuery}` : window.location.pathname);
  }, [indexQuery]);

  const refresh = () => setRefreshKey((value) => value + 1);

  function openUser(user: EmployeeLite) {
    const detail = new URLSearchParams({ month: (viewMode === "month" ? month : selectedDate).slice(0, 7) });
    if (indexQuery) detail.set("from", indexQuery);
    router.push(`/schedule_overview/${user.id}?${detail.toString()}`);
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadJabatan() {
      try {
        const body = await apiRequest<{ data: { id: number; name: string }[] }>("/jabatan", { query: { page: 1, limit: 100 } });
        if (active) setJabatan(body.data.map((item) => ({ id: item.id, name: item.name })));
      } catch {
        // Filter jabatan bersifat opsional.
      }
    }
    void loadJabatan();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = ++requestId.current;
      setLoading(true);

      void (async () => {
        try {
          const body = await schedulesApi.list({ startDate: rangeStart, endDate: rangeEnd, page, limit, search: debouncedSearch, jabatanId });
          if (current !== requestId.current) return;
          setRows(body.data);
          setMeta({ total: body.meta.total, totalPages: body.meta.totalPages });
        } catch (error) {
          if (current === requestId.current) {
            toast({ type: "error", title: "Gagal memuat jadwal", description: toErrorMessage(error, "Periksa koneksi API.") });
          }
        } finally {
          if (current === requestId.current) setLoading(false);
        }
      })();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [rangeStart, rangeEnd, page, limit, debouncedSearch, jabatanId, toast, refreshKey]);

  // Absensi pegawai pada halaman ini: sumber kotak warna validasi kehadiran di tanggal yang sudah lewat.
  const userIds = useMemo(() => rows.map((row) => row.user.id), [rows]);
  const attendanceKey = `${rangeStart}|${rangeEnd}|${userIds.join(",")}|${refreshKey}`;
  const [attendance, setAttendance] = useState<{ key: string; data: AttendanceByUser } | null>(null);

  useEffect(() => {
    if (userIds.length === 0) return;
    let active = true;
    void fetchAttendanceForUsers(userIds, rangeStart, rangeEnd).then((data) => {
      if (!active) return;
      setAttendance({ key: attendanceKey, data });
      if (Array.from(data.values()).every((value) => value === null)) {
        toast({ type: "error", title: "Absensi tidak dapat dimuat", description: "Kotak validasi kehadiran pada tanggal lampau belum tampil." });
      }
    });
    return () => { active = false; };
  }, [attendanceKey, userIds, rangeStart, rangeEnd, toast]);

  const attendanceByUser = attendance?.key === attendanceKey ? attendance.data : null;

  return { today, viewMode, selectedDate, setSelectedDate, month, setMonth, canGoBack, dates, nextWeek, previousWeek, filterOpen, setFilterOpen, jabatanId, setJabatanId, jabatan, hasFilter, rows, meta, page, setPage, limit, setLimit, search, setSearch, loading, dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, setShiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay, resetFilters, changeViewMode, refresh, openUser, attendanceByUser };
}
