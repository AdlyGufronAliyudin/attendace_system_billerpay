"use client";

import { Suspense } from "react";
import { Pagination } from "@/shared/components/ui/pagination";
import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { OvertimeFormModal } from "@/features/overtime/components/overtime-form-modal";
import { DayActionModal } from "@/features/schedules/components/day-action-modal";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { ScheduleOverviewToolbar } from "@/features/schedules/components/schedule-overview-toolbar";
import { WeekNavigator } from "@/features/schedules/components/week-navigator";
import { OverviewScheduleTable } from "@/features/schedules/components/overview-schedule-table";
import { StatusLegend } from "@/features/schedules/components/status-legend";
import { useScheduleOverview } from "@/features/schedules/hooks/use-schedule-overview";

function ScheduleOverviewContent() {
  const { today, viewMode, selectedDate, setSelectedDate, month, setMonth, canGoBack, dates, nextWeek, previousWeek, jabatanId, setJabatanId, jabatan, hasFilter, rows, meta, page, setPage, limit, setLimit, search, setSearch, loading, dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, setShiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay, resetFilters, changeViewMode, refresh, openUser, attendanceByUser } = useScheduleOverview();

  return (
    <section className="flex h-(--page-height) min-h-[360px] flex-col gap-4">
      <div className="shrink-0">
        <ScheduleOverviewToolbar
          viewMode={viewMode}
          onViewModeChange={changeViewMode}
          selectedDate={selectedDate}
          onDateChange={(date) => { setSelectedDate(date); setPage(1); }}
          jabatanId={jabatanId}
          onJabatanChange={(value) => { setJabatanId(value); setPage(1); }}
          jabatan={jabatan}
          filterActive={hasFilter}
          onResetFilters={resetFilters}
          search={search}
          onSearchChange={setSearch}
          onAssignShift={() => { setShiftPrefill(null); setShiftFormOpen(true); }}
          onAssignOvertime={() => { setOvertimePrefill(null); setOvertimeFormOpen(true); }}
          onRefresh={refresh}
          refreshing={loading}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {viewMode === "month"
          ? <MonthNavigator month={month} today={today} onChange={setMonth} />
          : <WeekNavigator start={dates[0]} end={dates[6]} canPrevious={canGoBack} onPrevious={previousWeek} onNext={nextWeek} />}
        <StatusLegend />
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white">
        <OverviewScheduleTable
          mode={viewMode}
          rows={rows}
          dates={dates}
          today={today}
          loading={loading}
          startNumber={(page - 1) * limit}
          attendanceByUser={attendanceByUser}
          onOpenUser={openUser}
          onPickDay={openDay}
        />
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
export function ScheduleOverviewView() {
  return (
    <Suspense fallback={null}>
      <ScheduleOverviewContent />
    </Suspense>
  );
}