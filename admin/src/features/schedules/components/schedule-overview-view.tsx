"use client";

import { Suspense } from "react";
import { CalendarPlus, Clock3, Filter, RefreshCw, Search, X } from "lucide-react";
import { formatDateID } from "@/shared/lib/dates";
import { Button } from "@/shared/components/ui/button";
import { Pagination } from "@/shared/components/ui/pagination";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { AssignmentFormModal } from "@/features/shift-templates/components/assignment-form-modal";
import { OvertimeFormModal } from "@/features/overtime/components/overtime-form-modal";
import { DayActionModal } from "@/features/schedules/components/day-action-modal";
import { monthLabel } from "@/features/schedules/utils/month-grid";
import { MonthNavigator } from "@/features/schedules/components/month-navigator";
import { OverviewScheduleTable } from "@/features/schedules/components/overview-schedule-table";
import { StatusLegend } from "@/features/schedules/components/status-legend";
import { useScheduleOverview } from "@/features/schedules/hooks/use-schedule-overview";

function ScheduleOverviewContent() {
  const { today, viewMode, selectedDate, setSelectedDate, month, setMonth, canGoBack, dates, nextWeek, previousWeek, filterOpen, setFilterOpen, jabatanId, setJabatanId, jabatan, hasFilter, rows, meta, page, setPage, limit, setLimit, search, setSearch, loading, dayTarget, dayMenuOpen, setDayMenuOpen, shiftPrefill, setShiftPrefill, shiftFormOpen, setShiftFormOpen, overtimePrefill, setOvertimePrefill, overtimeFormOpen, setOvertimeFormOpen, openEditShift, openOvertimeForDay, openDay, resetFilters, changeViewMode, refresh, openUser, attendanceByUser } = useScheduleOverview();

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
export function ScheduleOverviewView() {
  return (
    <Suspense fallback={null}>
      <ScheduleOverviewContent />
    </Suspense>
  );
}