"use client";

import { Suspense } from "react";
import { ArrowLeft, CalendarRange, ChevronLeft, Clock, RefreshCw } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { EmployeeAvatar } from "@/features/employees/components/employee-avatar";
import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { OvertimeFormModal } from "@/features/overtime/components/overtime-form-modal";
import { DayActionModal } from "@/features/schedules/components/day-action-modal";
import { UserMonthCalendar } from "@/features/schedules/components/user-month-calendar";
import { UserManualTemplateModal } from "@/features/schedules/components/user-manual-template-modal";
import { LEGEND_ORDER, STATUS_META, StatusSwatch } from "@/features/schedules/components/day-status";
import type { StatusKey } from "@/features/schedules/components/day-status";
import { formatHours, monthLabel } from "@/features/schedules/utils/month-grid";
import { useUserSchedule } from "@/features/schedules/hooks/use-user-schedule";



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

function UserScheduleDetailContent() {
  const { router, today, month, user, photoKey, entries, attendances, attendanceKnown, score, loading, notFound, dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay, manualOpen, setManualOpen, refresh, backHref, changeMonth, openOvertimeForUser, stats } = useUserSchedule();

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
export function UserScheduleView() {
  return (
    <Suspense fallback={null}>
      <UserScheduleDetailContent />
    </Suspense>
  );
}
