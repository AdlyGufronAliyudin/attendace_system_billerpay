"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CalendarPlus, Clock3, Filter, RefreshCw, Search, X } from "lucide-react";

import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { addDays, eachISODate, formatDateID, parseISODate, startOfWeek, toISODate, todayISO } from "@/lib/dates";

import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";

import type { DayEntry, EmployeeLite, ScheduleResponse, ScheduleRow } from "@/components/schedules/types";
import type { JabatanLite } from "@/components/shift-schedule/types";

import { AssignmentFormModal } from "@/components/shift-schedule/assignment-form-modal";
import type { AssignmentPrefill } from "@/components/shift-schedule/assignment-form-modal";
import { OvertimeFormModal } from "@/components/overtime/overtime-form-modal";
import type { OvertimePrefill } from "@/components/overtime/overtime-form-modal";
import { DayActionModal } from "@/components/schedules/day-action-modal";
import type { DayTarget } from "@/components/schedules/day-action-modal";

import { fetchAttendanceForUsers } from "@/components/schedules/attendance-api";
import type { AttendanceByUser } from "@/components/schedules/attendance-api";
import { datesOfMonth, monthLabel, parseMonthParam } from "@/components/schedules/month-grid";
import { MonthNavigator } from "@/components/schedules/month-navigator";
import { OverviewScheduleTable } from "@/components/schedules/overview-schedule-table";
import type { TableMode } from "@/components/schedules/overview-schedule-table";
import { StatusLegend } from "@/components/schedules/status-legend";

const mondayOf = (dateString: string) => toISODate(startOfWeek(parseISODate(dateString)));

function parseDateParam(value: string | null, fallback: string) {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) && toISODate(parseISODate(value)) === value ? value : fallback;
}

function ScheduleOverviewContent() {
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

  const [dayTarget, setDayTarget] = useState<DayTarget | null>(null);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);
  const [shiftPrefill, setShiftPrefill] = useState<AssignmentPrefill | null>(null);
  const [shiftFormOpen, setShiftFormOpen] = useState(false);
  const [overtimePrefill, setOvertimePrefill] = useState<OvertimePrefill | null>(null);
  const [overtimeFormOpen, setOvertimeFormOpen] = useState(false);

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

  function openDay(user: EmployeeLite, entry: DayEntry) {
    setDayTarget({ user, date: entry.date, entry });
    setDayMenuOpen(true);
  }

  function openEditShift() {
    if (!dayTarget) return;
    const { user, entry } = dayTarget;
    setShiftPrefill({ user, date: entry.date, isDayOff: entry.isDayOff, note: entry.note, shifts: entry.shifts });
    setDayMenuOpen(false);
    setShiftFormOpen(true);
  }

  function openOvertimeForDay() {
    if (!dayTarget) return;
    setOvertimePrefill({ user: dayTarget.user, date: dayTarget.date });
    setDayMenuOpen(false);
    setOvertimeFormOpen(true);
  }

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
        const response = await apiFetch("/jabatan?page=1&limit=100");
        if (!response.ok) return;
        const body = (await response.json()) as { data: { id: number; name: string }[] };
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

      const params = new URLSearchParams({ startDate: rangeStart, endDate: rangeEnd, page: String(page), limit: String(limit) });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (jabatanId) params.set("jabatanId", jabatanId);

      void (async () => {
        try {
          const response = await apiFetch(`/schedules?${params.toString()}`);
          if (!response.ok) throw new Error(await readError(response));
          const body = (await response.json()) as ScheduleResponse;
          if (current !== requestId.current) return;
          setRows(body.data);
          setMeta({ total: body.meta.total, totalPages: body.meta.totalPages });
        } catch (error) {
          if (current === requestId.current) {
            toast({ type: "error", title: "Gagal memuat jadwal", description: error instanceof Error ? error.message : "Periksa koneksi API." });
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

  const segment = (active: boolean) =>
    `h-8 rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${active ? "bg-white text-blue-700 shadow-sm" : "text-slate-600 hover:text-slate-800"}`;

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div>
        <p className="ml-1 hidden text-sm text-slate-600 xl:block">
          {viewMode === "week" ? (
            <>
              Jadwal <b className="text-slate-800">7 hari</b> · {formatDateID(dates[0], { day: "numeric", month: "short" })} – {formatDateID(dates[6])}
            </>
          ) : (
            <>
              Jadwal <b className="text-slate-800">satu bulan penuh</b> · {monthLabel(month)} ({dates.length} hari)
            </>
          )}
        </p>
      </div>

      <div className="shrink-0">
        <Toolbar
          left={
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => { setShiftPrefill(null); setShiftFormOpen(true); }}>
                <CalendarPlus size={16} />
                Tugaskan Shift
              </Button>
              <Button variant="secondary" onClick={() => { setOvertimePrefill(null); setOvertimeFormOpen(true); }}>
                <Clock3 size={16} />
                Tugaskan Lembur
              </Button>
            </div>
          }
          right={
            <>
              <div className="relative">
                <Button variant="secondary" onClick={() => setFilterOpen((value) => !value)} aria-expanded={filterOpen} aria-haspopup="true">
                  <Filter size={15} />
                  Filter
                  {hasFilter && <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />}
                </Button>

                {filterOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">Filter Jadwal</p>
                      <button type="button" onClick={() => setFilterOpen(false)} aria-label="Tutup filter" className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700">
                        <X size={15} />
                      </button>
                    </div>

                    <p className="mb-1 block text-xs font-medium text-slate-600">Tampilan Tabel</p>
                    <div role="radiogroup" aria-label="Tampilan tabel" className="mb-3 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                      <button type="button" role="radio" aria-checked={viewMode === "month"} onClick={() => changeViewMode("month")} className={segment(viewMode === "month")}>Satu bulan</button>
                      <button type="button" role="radio" aria-checked={viewMode === "week"} onClick={() => changeViewMode("week")} className={segment(viewMode === "week")}>Per minggu</button>
                    </div>

                    {viewMode === "week" ? (
                      <>
                        <label htmlFor="filter-date" className="mb-1 block text-xs font-medium text-slate-600">Tanggal Jadwal</label>
                        <input
                          id="filter-date"
                          type="date"
                          value={selectedDate}
                          onChange={(event) => {
                            if (event.target.value) {
                              setSelectedDate(event.target.value);
                              setPage(1);
                            }
                          }}
                          className="mb-3 h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
                        />
                        <p className="mb-3 text-[11px] text-slate-400">Kalender akan menampilkan Senin–Minggu pada minggu yang dipilih.</p>
                      </>
                    ) : (
                      <p className="mb-3 text-[11px] text-slate-400">Pilih bulan lewat pemilih bulan di atas tabel. Tanggal 1 sampai akhir bulan ditampilkan sekaligus.</p>
                    )}

                    <label htmlFor="filter-jabatan" className="mb-1 block text-xs font-medium text-slate-600">Jabatan</label>
                    <select
                      id="filter-jabatan"
                      value={jabatanId}
                      onChange={(event) => { setJabatanId(event.target.value); setPage(1); }}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Semua jabatan</option>
                      {jabatan.map((item) => <option key={item.id} value={String(item.id)}>{item.name}</option>)}
                    </select>

                    <div className="mt-4 flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={resetFilters}>Reset</Button>
                      <Button size="sm" onClick={() => setFilterOpen(false)}>Terapkan</Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari pegawai..."
                  aria-label="Cari pegawai"
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <Button variant="secondary" onClick={refresh} aria-label="Muat ulang">
                <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              </Button>
            </>
          }
        />
      </div>

     

      <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">
        <OverviewScheduleTable
          mode={viewMode}
          rows={rows}
          dates={dates}
          today={today}
          loading={loading}
          startNumber={(page - 1) * limit}
          attendanceByUser={attendanceByUser}
          canGoBack={canGoBack}
          onPreviousWeek={previousWeek}
          onNextWeek={nextWeek}
          onOpenUser={openUser}
          onPickDay={openDay}
        />
      </div>
        
         <div className="-mt-1 flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {viewMode === "month" ? <MonthNavigator month={month} today={today} onChange={setMonth} /> : <span />}
        <div className="flex min-w-0 flex-col gap-1 lg:items-end">
          <StatusLegend />
        </div>
      </div>

      <div className="shrink-0">
        <Pagination
          itemLabel="pegawai"
          page={Math.min(page, meta.totalPages || 1)}
          totalPages={Math.max(meta.totalPages, 1)}
          total={meta.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(value) => { setLimit(value); setPage(1); }}
        />
      </div>

      <DayActionModal
        open={dayMenuOpen}
        target={dayTarget}
        onClose={() => setDayMenuOpen(false)}
        onEditShift={openEditShift}
        onAssignOvertime={openOvertimeForDay}
        onChanged={refresh}
      />

      <AssignmentFormModal
        open={shiftFormOpen}
        editing={null}
        prefill={shiftPrefill}
        onClose={() => setShiftFormOpen(false)}
        onSaved={() => { setShiftFormOpen(false); refresh(); }}
      />
      
      <OvertimeFormModal
        open={overtimeFormOpen}
        prefill={overtimePrefill}
        onClose={() => setOvertimeFormOpen(false)}
        onSaved={() => { setOvertimeFormOpen(false); refresh(); }}
      />
      
    </section>
    
  );
}

// useSearchParams membutuhkan batas Suspense agar `next build` tidak gagal.
export default function ScheduleOverviewPage() {
  return (
    <Suspense fallback={null}>
      <ScheduleOverviewContent />
    </Suspense>
  );
}