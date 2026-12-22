"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CalendarRange, ChevronLeft, Clock, RefreshCw } from "lucide-react";

import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";

import type { DayEntry, EmployeeLite, ScheduleResponse } from "@/components/schedules/types";
import type { AttendanceReportItem, LeaderboardResponse } from "@/components/reports/types";

import { EmployeeAvatar } from "@/components/employees/employee-avatar";
import { AssignmentFormModal } from "@/components/shift-schedule/assignment-form-modal";
import type { AssignmentPrefill } from "@/components/shift-schedule/assignment-form-modal";
import { OvertimeFormModal } from "@/components/overtime/overtime-form-modal";
import type { OvertimePrefill } from "@/components/overtime/overtime-form-modal";
import { DayActionModal } from "@/components/schedules/day-action-modal";
import type { DayTarget } from "@/components/schedules/day-action-modal";
import { UserMonthCalendar } from "@/components/schedules/user-month-calendar";
import { UserManualTemplateModal } from "@/components/schedules/user-manual-template-modal";
import { computeMonthStats } from "@/components/schedules/user-month-stats";
import { fetchUserAttendance } from "@/components/schedules/attendance-api";
import { LEGEND_ORDER, STATUS_META, StatusSwatch } from "@/components/schedules/day-status";
import type { StatusKey } from "@/components/schedules/day-status";
import { datesOfMonth, formatHours, monthGrid, monthLabel, parseMonthParam } from "@/components/schedules/month-grid";

const BACK_HREF = "/schedule_overview";

type Score = { rank: number; totalScore: number } | null;

/** Satu baris ringkasan. Bila `status` diisi, baris juga berfungsi sebagai legend warna kalender. */
function SummaryRow({ label, value, strong = false, status }: { label: string; value: string; strong?: boolean; status?: StatusKey }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-1.5">
      <dt className="flex min-w-0 items-center gap-2 text-xs text-slate-500">
        {status && <StatusSwatch status={status} />}
        <span className="truncate">{label}</span>
      </dt>
      <dd className={`shrink-0 text-right text-sm tabular-nums ${strong ? "font-bold text-slate-900" : "font-semibold text-slate-800"}`}>{value}</dd>
    </div>
  );
}

async function fetchScore(userId: number, startDate: string, endDate: string): Promise<Score> {
  const query = new URLSearchParams({ startDate, endDate, userId: String(userId), page: "1", limit: "1" });
  const response = await apiFetch(`/reports/leaderboard?${query.toString()}`);
  if (!response.ok) throw new Error(await readError(response));
  const body = (await response.json()) as LeaderboardResponse;
  const row = body.data[0];
  return row ? { rank: row.rank, totalScore: row.totalScore } : null;
}

function UserScheduleDetailContent() {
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

  const [dayTarget, setDayTarget] = useState<DayTarget | null>(null);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);
  const [shiftPrefill, setShiftPrefill] = useState<AssignmentPrefill | null>(null);
  const [shiftFormOpen, setShiftFormOpen] = useState(false);
  const [overtimePrefill, setOvertimePrefill] = useState<OvertimePrefill | null>(null);
  const [overtimeFormOpen, setOvertimeFormOpen] = useState(false);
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
    void apiFetch(`/users/${userId}`)
      .then(async (response) => {
        if (!response.ok) return;
        const body = (await response.json()) as { photoKey?: string | null };
        if (active) setPhotoKey(body.photoKey ?? null);
      })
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
    const query = new URLSearchParams({ startDate: grid[0], endDate: grid[grid.length - 1], userId: String(userId), page: "1", limit: "1" });
    const days = datesOfMonth(month);
    const [from, to] = [days[0], days[days.length - 1]];
    // Absensi & skor bersifat pelengkap: kegagalannya tidak boleh menggagalkan kalender.
    const extras = Promise.all([
      fetchUserAttendance(userId, from, to).catch(() => null),
      fetchScore(userId, from, to).catch(() => null),
    ]);
    try {
      const response = await apiFetch(`/schedules?${query.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as ScheduleResponse;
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
      if (current === requestId.current) toast({ type: "error", title: "Gagal memuat jadwal", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      if (current === requestId.current) setLoading(false);
    }
  }, [userId, month, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  function openDay(entry: DayEntry) {
    if (!user) return;
    setDayTarget({ user, date: entry.date, entry });
    setDayMenuOpen(true);
  }

  function openEditShift() {
    if (!dayTarget) return;
    const { user: target, entry } = dayTarget;
    setShiftPrefill({ user: target, date: entry.date, isDayOff: entry.isDayOff, note: entry.note, shifts: entry.shifts });
    setDayMenuOpen(false);
    setShiftFormOpen(true);
  }

  function openOvertimeForDay() {
    if (!dayTarget) return;
    setOvertimePrefill({ user: dayTarget.user, date: dayTarget.date });
    setDayMenuOpen(false);
    setOvertimeFormOpen(true);
  }

  // Tombol toolbar: pegawai terkunci (fixedUser), tanggal bebas dipilih di modal.
  function openOvertimeForUser() {
    setOvertimePrefill(null);
    setOvertimeFormOpen(true);
  }

  const stats = useMemo(() => computeMonthStats(entries, attendances, month, { today, attendanceKnown }), [entries, attendances, month, today, attendanceKnown]);

  if (notFound && !loading) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-base font-semibold text-slate-800">Pegawai tidak ditemukan</p>
        <p className="text-sm text-slate-500">Pegawai mungkin sudah nonaktif atau tautan tidak valid.</p>
        <Button variant="secondary" onClick={() => router.push(backHref)}><ArrowLeft size={15} />Kembali ke Kalender Jadwal</Button>
      </section>
    );
  }

  const scroll = "[scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";
  const dayCount = (key: StatusKey) => (key === "alpa" && !stats.attendanceKnown ? "–" : `${stats.counts[key]} hari`);

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <>
              <Button variant="secondary" onClick={() => router.push(backHref)} aria-label="Kembali ke Kalender Jadwal" title="Kembali ke Kalender Jadwal" className="shrink-0 px-2.5">
                <ChevronLeft size={18} />
              </Button>
              <EmployeeAvatar userId={user?.id} photoKey={photoKey} name={user?.nama ?? "pegawai"} className="h-10 w-10 rounded-full" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-800">{user?.nama ?? "Memuat..."}</p>
                <p className="truncate text-xs text-slate-500">{user ? (user.jabatan?.name ?? "Tanpa jabatan") : "\u00A0"}</p>
              </div>
            </>
          }
          right={
            <>
              <Button variant="secondary" onClick={openOvertimeForUser} disabled={!user}><Clock size={15} />Tugaskan Lembur</Button>
              <Button onClick={() => setManualOpen(true)} disabled={!user}><CalendarRange size={15} />Penugasan Manual</Button>
              <Button variant="secondary" onClick={refresh} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>

      <div className={`min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white p-4 ${scroll}`}>
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_250px]">
          <div className="space-y-2">
            <UserMonthCalendar month={month} entries={entries} attendances={attendances} attendanceKnown={attendanceKnown} today={today} loading={loading} onMonthChange={changeMonth} onPickDay={openDay} />
            <p className="text-[11px] text-slate-400">Klik tanggal untuk menugaskan shift atau lembur. Tanggal yang sudah lewat ditandai Terlewat; arahkan kursor ke sel untuk melihat jadwal shift-nya.</p>
          </div>

          <aside className="space-y-2">
            <div>
              <p className="text-xs font-semibold text-slate-400">Ringkasan</p>
              <h3 className="text-sm font-semibold capitalize text-slate-800">{monthLabel(month)}</h3>
            </div>
            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              <SummaryRow label="Hari kerja" value={`${stats.workDays} hari`} />
              <SummaryRow label="Jam kerja" value={formatHours(stats.workMinutes)} />
              <SummaryRow label="Jam lembur" value={formatHours(stats.overtime)} />
              <SummaryRow label="Jam telat" value={formatHours(stats.lateMinutes)} />
              <div className="divide-y divide-slate-100" role="group" aria-label="Keterangan warna kalender">
                {LEGEND_ORDER.map((key) => <SummaryRow key={key} status={key} label={STATUS_META[key].legend} value={dayCount(key)} />)}
              </div>
              <SummaryRow label="Total masuk" value={`${stats.present} hari`} />
              <SummaryRow strong label="Score" value={score ? `${score.totalScore} · #${score.rank}` : `${attendances.filter((item) => item.date.startsWith(month)).reduce((sum, item) => sum + item.score, 0)}`} />
            </dl>
          </aside>
        </div>
      </div>

      <DayActionModal open={dayMenuOpen} target={dayTarget} onClose={() => setDayMenuOpen(false)} onEditShift={openEditShift} onAssignOvertime={openOvertimeForDay} onChanged={refresh} />

      <AssignmentFormModal open={shiftFormOpen} editing={null} prefill={shiftPrefill} onClose={() => setShiftFormOpen(false)} onSaved={() => { setShiftFormOpen(false); refresh(); }} />

      <OvertimeFormModal open={overtimeFormOpen} prefill={overtimePrefill} fixedUser={user} onClose={() => setOvertimeFormOpen(false)} onSaved={() => { setOvertimeFormOpen(false); refresh(); }} />

      <UserManualTemplateModal open={manualOpen} user={user} initialPattern="WEEKLY" anchorMonth={month} onClose={() => setManualOpen(false)} onSaved={() => { setManualOpen(false); refresh(); }} />
    </section>
  );
}

// useSearchParams membutuhkan batas Suspense agar `next build` tidak gagal.
export default function UserScheduleDetailPage() {
  return (
    <Suspense fallback={null}>
      <UserScheduleDetailContent />
    </Suspense>
  );
}
