"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Toolbar } from "@/components/ui/toolbar";
import { EmployeeSelect } from "@/components/employees/employee-select";
import { monthGrid, monthLabel, shiftMonth } from "@/components/schedules/month-grid";
import type { EmployeeLite } from "@/components/schedules/types";
import { DayDetailModal } from "@/components/reports/day-detail-modal";
import { FilterPopover, fieldLabelClass, selectClass } from "@/components/reports/filter-popover";
import { useJabatanOptions } from "@/components/reports/use-jabatan-options";
import type { CalendarDay, CalendarResponse } from "@/components/reports/types";
import { useToast } from "@/providers/toast-provider";

const WEEKDAY_HEAD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const legend = [
  { label: "Tepat waktu", tone: "bg-emerald-500" },
  { label: "Terlambat", tone: "bg-red-500" },
  { label: "Izin / Sakit", tone: "bg-amber-400" },
  { label: "Lembur", tone: "bg-violet-500" },
];

function Mark({ count, tone, label }: { count: number; tone: string; label: string }) {
  if (count === 0) return null;
  return (
    <span className={`flex items-center justify-between gap-1 rounded px-1 py-0.5 text-[10px] font-semibold leading-3 ${tone}`} title={`${count} ${label}`}>
      <span className="truncate">{label}</span>
      <span className="tabular-nums">{count}</span>
    </span>
  );
}

export default function AttendanceCalendarPage() {
  const { toast } = useToast();
  const jabatanOptions = useJabatanOptions();
  const today = todayISO();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [jabatanId, setJabatanId] = useState("");
  const [employee, setEmployee] = useState<EmployeeLite[]>([]);
  const [days, setDays] = useState<CalendarDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const employeeId = employee[0]?.id ?? null;

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ month });
    if (jabatanId) params.set("jabatanId", jabatanId);
    if (employeeId) params.set("userId", String(employeeId));
    try {
      const response = await apiFetch(`/reports/calendar?${params.toString()}`);
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as CalendarResponse;
      setDays(body.days);
    } catch (error) {
      setDays([]);
      toast({ type: "error", title: "Gagal memuat kalender kehadiran", description: error instanceof Error ? error.message : "Periksa koneksi API." });
    } finally {
      setLoading(false);
    }
  }, [month, jabatanId, employeeId, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load, refreshKey]);

  const grid = useMemo(() => monthGrid(month), [month]);
  const byDate = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);
  const thisMonth = today.slice(0, 7);

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[300px] flex-col gap-4">
      <div className="shrink-0">
        <Toolbar
          left={
            <div className="flex items-center gap-1.5">
              <Button variant="secondary" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
              <span className="min-w-36 text-center text-sm font-semibold capitalize text-slate-700">{monthLabel(month)}</span>
              <Button variant="secondary" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
              <Button variant="secondary" onClick={() => setMonth(thisMonth)} disabled={month === thisMonth}>Bulan ini</Button>
            </div>
          }
          right={
            <>
              <FilterPopover title="Filter Kalender" width="w-72" active={Boolean(jabatanId || employeeId)} onReset={() => { setJabatanId(""); setEmployee([]); }}>
                <div>
                  <label className={fieldLabelClass}>Jabatan</label>
                  <select value={jabatanId} onChange={(event) => setJabatanId(event.target.value)} aria-label="Filter jabatan" className={selectClass}>
                    <option value="">Semua jabatan</option>
                    {jabatanOptions.map((jabatan) => <option key={jabatan.id} value={String(jabatan.id)}>{jabatan.name}</option>)}
                  </select>
                </div>
                <EmployeeSelect label="Pegawai" selected={employee} onChange={setEmployee} />
              </FilterPopover>
              <Button variant="secondary" onClick={() => setRefreshKey((value) => value + 1)} aria-label="Muat ulang"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></Button>
            </>
          }
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        {legend.map((item) => <span key={item.label} className="inline-flex items-center gap-1.5"><span className={`size-2 rounded-full ${item.tone}`} />{item.label}</span>)}
        {employee[0] && <span className="ml-auto font-medium text-slate-700">{employee[0].nama}</span>}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5 [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]" aria-busy={loading}>
        <div className="grid grid-cols-7 gap-1">
          {WEEKDAY_HEAD.map((label, index) => <div key={label} className={`py-1 text-center text-[10px] font-semibold uppercase tracking-wide ${index >= 5 ? "text-red-500" : "text-slate-500"}`}>{label}</div>)}
          {grid.map((date) => {
            const dayNumber = Number(date.slice(8));
            if (!date.startsWith(month)) {
              return <div key={date} className="min-h-[88px] rounded-md border border-dashed border-slate-200 p-1 text-[10px] text-slate-300">{dayNumber}</div>;
            }
            const day = byDate.get(date);
            const isToday = date === today;
            const empty = !day || (day.onTime + day.late + day.leave + day.overtime === 0);
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelectedDate(date)}
                title={`Lihat detail · ${date}`}
                className={`flex min-h-[88px] flex-col gap-1 rounded-md border bg-white p-1 text-left transition hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${isToday ? "border-blue-600 ring-1 ring-blue-600" : "border-slate-200"} ${loading ? "animate-pulse" : ""}`}
              >
                <span className={`inline-flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${isToday ? "bg-blue-600 text-white" : "text-slate-700"}`}>{dayNumber}</span>
                {!empty && day && (
                  <span className="flex flex-col gap-0.5">
                    <Mark count={day.onTime} tone="bg-emerald-50 text-emerald-700" label="Tepat" />
                    <Mark count={day.late} tone="bg-red-50 text-red-700" label="Telat" />
                    <Mark count={day.leave} tone="bg-amber-100 text-amber-800" label="Izin" />
                    <Mark count={day.overtime} tone="bg-violet-100 text-violet-700" label="Lembur" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <DayDetailModal date={selectedDate} userId={employeeId} jabatanId={jabatanId} onClose={() => setSelectedDate(null)} />
    </section>
  );
}
