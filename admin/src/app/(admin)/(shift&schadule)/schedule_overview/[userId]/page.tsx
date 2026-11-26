"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, CalendarPlus, CalendarRange, RefreshCw } from "lucide-react";

import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";

import type { DayEntry, EmployeeLite, ScheduleResponse, ShiftBrief } from "@/components/schedules/types";

import { AssignmentFormModal } from "@/components/shift-schedule/assignment-form-modal";
import type { AssignmentPrefill } from "@/components/shift-schedule/assignment-form-modal";
import { OvertimeFormModal } from "@/components/overtime/overtime-form-modal";
import type { OvertimePrefill } from "@/components/overtime/overtime-form-modal";
import { DayActionModal } from "@/components/schedules/day-action-modal";
import type { DayTarget } from "@/components/schedules/day-action-modal";
import { describeEntry } from "@/components/schedules/slot-preview";
import { UserMonthCalendar } from "@/components/schedules/user-month-calendar";
import { UserManualTemplateModal } from "@/components/schedules/user-manual-template-modal";
import type { ManualPattern } from "@/components/schedules/user-manual-template-modal";
import { formatHours, monthGrid, monthLabel, shiftMinutes } from "@/components/schedules/month-grid";

const BACK_HREF = "/schedule_overview";

function StatTile({ label, value, tone }: { label: string; value: string | number; tone: string }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 ${tone}`}>
      <p className="text-xl font-bold tabular-nums">{value}</p>
      <p className="text-[11px] font-medium opacity-80">{label}</p>
    </div>
  );
}

export default function UserScheduleDetailPage() {
  const router = useRouter();
  const params = useParams<{ userId: string }>();
  const { toast } = useToast();
  const userId = Number(params.userId);

  const [today] = useState(() => todayISO());
  const [month, setMonth] = useState(today.slice(0, 7));
  const [user, setUser] = useState<(EmployeeLite & { role: string }) | null>(null);
  const [entries, setEntries] = useState<DayEntry[]>([]);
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
  const [manualPattern, setManualPattern] = useState<ManualPattern>("WEEKLY");

  const refresh = () => setRefreshKey((value) => value + 1);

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
    try {
      const response = await apiFetch(`/schedules?${query.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as ScheduleResponse;
      if (current !== requestId.current) return;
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

  useEffect(() => { void load(); }, [load, refreshKey]);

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

  function openManual(pattern: ManualPattern) {
    setManualPattern(pattern);
    setManualOpen(true);
  }

  const summary = useMemo(() => {
    let work = 0, off = 0, leave = 0, unscheduled = 0, overtime = 0, workMinutes = 0;
    const used = new Map<number, ShiftBrief>();

    for (const entry of entries) {
      if (!entry.date.startsWith(month)) continue;
      overtime += entry.overtimes.length;
      if (entry.leave) leave += 1;
      else if (entry.isDayOff) off += 1;
      else if (entry.shifts.length > 0) {
        work += 1;
        for (const shift of entry.shifts) {
          workMinutes += shiftMinutes(shift.startTime, shift.endTime);
          used.set(shift.id, shift);
        }
      } else unscheduled += 1;
    }

    return { work, off, leave, unscheduled, overtime, workMinutes, used: [...used.values()] };
  }, [entries, month]);

  const todayEntry = entries.find((entry) => entry.date === today);
  const title = monthLabel(month);

  if (notFound && !loading) {
    return (
      <section className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-base font-semibold text-slate-800">Pegawai tidak ditemukan</p>
        <p className="text-sm text-slate-500">Pegawai mungkin sudah nonaktif atau tautan tidak valid.</p>
        <Button variant="secondary" onClick={() => router.push(BACK_HREF)}><ArrowLeft size={15} />Kembali ke Kalender Jadwal</Button>
      </section>
    );
  }

  const scroll = "[scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-slate-800">{user?.nama ?? "Memuat..."}</p>
              <p className="truncate text-xs text-slate-500">{user ? `${user.employeeCode}${user.jabatan ? ` · ${user.jabatan.name}` : ""}` : "\u00A0"}</p>
            </div>
          }
          right={<Button variant="secondary" onClick={refresh} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>}
        />
      </div>

      <div className={`min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white p-4 ${scroll}`}>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
          <div className="space-y-2">
            <UserMonthCalendar month={month} entries={entries} today={today} loading={loading} onMonthChange={setMonth} onPickDay={openDay} />
            <p className="text-[11px] text-slate-400">Klik tanggal untuk menugaskan shift atau lembur.</p>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ringkasan</p>
              <h3 className="text-base font-semibold capitalize text-slate-800">{monthLabel(month)}</h3>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <StatTile label="Hari kerja" value={summary.work} tone="bg-blue-50 text-blue-700" />
              <StatTile label="Libur" value={summary.off} tone="bg-slate-100 text-slate-700" />
              <StatTile label="Izin / sakit" value={summary.leave} tone="bg-amber-50 text-amber-800" />
              <StatTile label="Lembur" value={summary.overtime} tone="bg-violet-50 text-violet-700" />
            </div>

            <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200 text-sm">
              <div className="flex items-center justify-between gap-3 px-3 py-2"><dt className="text-slate-500">Total jam kerja</dt><dd className="font-semibold text-slate-800">{summary.workMinutes > 0 ? formatHours(summary.workMinutes) : "–"}</dd></div>
              {summary.unscheduled > 0 && <div className="flex items-center justify-between gap-3 px-3 py-2"><dt className="text-amber-700">Belum diatur</dt><dd className="font-semibold text-amber-700">{summary.unscheduled} hari</dd></div>}
              <div className="flex items-center justify-between gap-3 px-3 py-2"><dt className="text-slate-500">Hari ini</dt><dd className="truncate text-right font-semibold text-slate-800">{todayEntry ? describeEntry(todayEntry) : "–"}</dd></div>
            </dl>

            {summary.used.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
                {summary.used.map((shift) => <span key={shift.id} className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ backgroundColor: shift.color }} />{shift.name} <span className="tabular-nums text-slate-400">{shift.startTime}–{shift.endTime}</span></span>)}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <Button variant="secondary" onClick={() => router.push(BACK_HREF)}><ArrowLeft size={15} />Kembali ke Kalender Jadwal</Button>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span className="hidden text-xs font-medium text-slate-500 sm:inline">Penugasan manual:</span>
          <Button onClick={() => openManual("WEEKLY")} disabled={!user}><CalendarPlus size={15} />Mingguan</Button>
          <Button onClick={() => openManual("MONTHLY")} disabled={!user}><CalendarDays size={15} />Bulanan</Button>
          <Button onClick={() => openManual("YEARLY")} disabled={!user}><CalendarRange size={15} />Tahunan</Button>
        </div>
      </div>

      <DayActionModal open={dayMenuOpen} target={dayTarget} onClose={() => setDayMenuOpen(false)} onEditShift={openEditShift} onAssignOvertime={openOvertimeForDay} onChanged={refresh} />

      <AssignmentFormModal open={shiftFormOpen} editing={null} prefill={shiftPrefill} onClose={() => setShiftFormOpen(false)} onSaved={() => { setShiftFormOpen(false); refresh(); }} />

      <OvertimeFormModal open={overtimeFormOpen} prefill={overtimePrefill} onClose={() => setOvertimeFormOpen(false)} onSaved={() => { setOvertimeFormOpen(false); refresh(); }} />

      <UserManualTemplateModal open={manualOpen} user={user} initialPattern={manualPattern} anchorMonth={month} onClose={() => setManualOpen(false)} onSaved={() => { setManualOpen(false); refresh(); }} />
    </section>
  );
}
