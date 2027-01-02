"use client";

import { Suspense } from "react";
import { useDragScroll } from "@/shared/hooks/use-drag-scroll";
import { Pagination } from "@/shared/components/ui/pagination";
import { ScheduleActionModals } from "@/features/schedules/components/schedule-action-modals";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { ScheduleOverviewToolbar } from "@/features/schedules/components/schedule-overview-toolbar";
import { WeekNavigator } from "@/features/schedules/components/week-navigator";
import { OverviewScheduleTable } from "@/features/schedules/components/overview-schedule-table";
import { StatusLegend } from "@/features/schedules/components/status-legend";
import { useScheduleOverview } from "@/features/schedules/hooks/use-schedule-overview";

function ScheduleOverviewContent() {
  const { today, viewMode, selectedDate, setSelectedDate, month, setMonth, canGoBack, dates, nextWeek, previousWeek, jabatanId, setJabatanId, jabatan, hasFilter, rows, meta, page, setPage, limit, setLimit, search, setSearch, loading, actions, resetFilters, changeViewMode, refresh, openUser, attendanceByUser } = useScheduleOverview();
  const { dragProps } = useDragScroll<HTMLDivElement>();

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
          onAssignShift={() => { actions.setShiftPrefill(null); actions.setShiftFormOpen(true); }}
          onAssignOvertime={() => { actions.setOvertimePrefill(null); actions.setOvertimeFormOpen(true); }}
          onAddLeave={() => { actions.setLeavePrefill(null); actions.setLeaveFormOpen(true); }}
          onSwap={() => { actions.setSwapPrefill(null); actions.setSwapFormOpen(true); }}
          onRefresh={refresh}
          refreshing={loading}
        />
      </div>

      <div className="shrink-0">
        {viewMode === "month"
          ? <MonthNavigator month={month} today={today} onChange={setMonth} />
          : <WeekNavigator start={dates[0]} end={dates[6]} canPrevious={canGoBack} onPrevious={previousWeek} onNext={nextWeek} />}
      </div>

      <div
        {...dragProps}
        className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white cursor-grab data-[dragging]:cursor-grabbing"
      >
        <OverviewScheduleTable
          mode={viewMode}
          rows={rows}
          dates={dates}
          today={today}
          loading={loading}
          startNumber={(page - 1) * limit}
          attendanceByUser={attendanceByUser}
          onOpenUser={openUser}
          onPickDay={actions.openDay}
        />
      </div>

      <div className="shrink-0">
        <Pagination
          info={<StatusLegend />}
          page={Math.min(page, meta.totalPages || 1)}
          totalPages={Math.max(meta.totalPages, 1)}
          total={meta.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(value) => { setLimit(value); setPage(1); }}
        />
      </div>

      <ScheduleActionModals actions={actions} onChanged={refresh} />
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