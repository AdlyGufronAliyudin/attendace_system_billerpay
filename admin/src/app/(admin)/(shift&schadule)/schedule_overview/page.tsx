"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarPlus,
  Clock3,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Filter,
  X,
} from "lucide-react";

import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import {
  addDays,
  eachISODate,
  formatDateID,
  parseISODate,
  todayISO,
} from "@/lib/dates";

import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { Toolbar } from "@/components/ui/toolbar";
import { useToast } from "@/providers/toast-provider";

import type {
  DayEntry,
  ScheduleResponse,
  ScheduleRow,
} from "@/components/schedules/types";

import { contrastText } from "@/components/shift-schedule/types";

import type {
  JabatanLite,
  Shift,
  ShiftListResponse,
} from "@/components/shift-schedule/types";

import { AssignmentFormModal } from "@/components/shift-schedule/assignment-form-modal";
import type { AssignmentPrefill } from "@/components/shift-schedule/assignment-form-modal";

import { OvertimeFormModal } from "@/components/overtime/overtime-form-modal";
import type { OvertimePrefill } from "@/components/overtime/overtime-form-modal";

import {
  DayActionModal,
  DayTarget,
} from "@/components/schedules/day-action-modal";

import type { EmployeeLite } from "@/components/schedules/types";

const LEAVE_LABEL = {
  SAKIT: "Sakit",
  IZIN: "Izin",
  LAINNYA: "Izin",
} as const;

function toLocalISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getMondayISO(dateString: string): string {
  const date = parseISODate(dateString);
  const offset = (date.getDay() + 6) % 7;

  return toLocalISODate(addDays(date, -offset));
}

function OvertimeTag({ entry }: { entry: DayEntry }) {
  if (entry.overtimes.length === 0) return null;

  return (
    <span
      title={entry.overtimes
        .map((item) => `${item.startTime}-${item.endTime}`)
        .join(", ")}
      className="mt-1 flex items-center justify-center gap-1 rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-semibold text-violet-700"
    >
      <Clock3 size={10} />
      Lembur {entry.overtimes[0].startTime}
      {entry.overtimes.length > 1
        ? ` +${entry.overtimes.length - 1}`
        : ""}
    </span>
  );
}

function ScheduleCell({ entry }: { entry: DayEntry | undefined }) {
  if (!entry) {
    return (
      <span className="block h-10 animate-pulse rounded-md bg-slate-100" />
    );
  }

  return (
    <>
      <ScheduleCellBody entry={entry} />
      <OvertimeTag entry={entry} />
    </>
  );
}

function ScheduleCellBody({ entry }: { entry: DayEntry }) {
  if (entry.leave) {
    return (
      <span className="inline-flex w-full items-center justify-center rounded-md bg-amber-100 px-2 py-1.5 text-[11px] font-bold text-amber-800">
        {LEAVE_LABEL[entry.leave.type]}
      </span>
    );
  }

  if (entry.isDayOff) {
    return (
      <span className="inline-flex w-full items-center justify-center rounded-md bg-slate-200 px-2 py-1.5 text-[11px] font-bold text-slate-600">
        Libur
      </span>
    );
  }

  if (entry.shifts.length === 0) {
    return (
      <span className="inline-flex w-full items-center justify-center rounded-md border border-dashed border-slate-300 px-2 py-1.5 text-[11px] text-slate-400">
        –
      </span>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      {entry.shifts.map((shift) => (
        <span
          key={shift.id}
          title={`${shift.name} ${shift.startTime}-${shift.endTime}`}
          className="block rounded-md px-2 py-1 text-center leading-tight"
          style={{
            backgroundColor: shift.color,
            color: contrastText(shift.color),
          }}
        >
          <span className="block text-[11px] font-bold">
            {shift.code}
          </span>

          <span className="block text-[10px] tabular-nums opacity-90">
            {shift.startTime}–{shift.endTime}
          </span>
        </span>
      ))}
    </div>
  );
}

export default function ScheduleOverviewPage() {
  const { toast } = useToast();
  const router = useRouter();

  const [today] = useState(() => todayISO());
  const [selectedDate, setSelectedDate] = useState(today);

  const initialWeekStart = useMemo(
    () => getMondayISO(today),
    [today]
  );

  const weekStart = useMemo(
    () => getMondayISO(selectedDate),
    [selectedDate]
  );

  const canGoBack = weekStart !== initialWeekStart;

  const dates = useMemo(
    () =>
      eachISODate(
        parseISODate(weekStart),
        addDays(parseISODate(weekStart), 6)
      ),
    [weekStart]
  );

  const nextWeek = useCallback(() => {
    setSelectedDate((current) =>
      toLocalISODate(
        addDays(parseISODate(current), 7)
      )
    );
  }, []);

  const previousWeek = useCallback(() => {
    setSelectedDate((current) =>
      toLocalISODate(
        addDays(parseISODate(current), -7)
      )
    );
  }, []);

  const [filterOpen, setFilterOpen] = useState(false);

  const [jabatanId, setJabatanId] = useState("");
  const [jabatan, setJabatan] = useState<JabatanLite[]>([]);

  const hasFilter =
    selectedDate !== today || Boolean(jabatanId);

  function resetFilters() {
    setSelectedDate(today);
    setJabatanId("");
    setPage(1);
  }

  const [rows, setRows] = useState<ScheduleRow[]>([]);

  const [meta, setMeta] = useState({
    total: 0,
    totalPages: 1,
  });

  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  const requestId = useRef(0);

  const [shifts, setShifts] = useState<Shift[]>([]);

  const [dayTarget, setDayTarget] = useState<DayTarget | null>(null);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);

  const [shiftPrefill, setShiftPrefill] =
    useState<AssignmentPrefill | null>(null);

  const [shiftFormOpen, setShiftFormOpen] = useState(false);

  const [overtimePrefill, setOvertimePrefill] =
    useState<OvertimePrefill | null>(null);

  const [overtimeFormOpen, setOvertimeFormOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadShifts() {
      try {
        const response = await apiFetch(
          "/shifts?page=1&limit=100&status=ACTIVE"
        );

        if (response.ok && active) {
          setShifts(
            ((await response.json()) as ShiftListResponse).data
          );
        }
      } catch {
      }
    }

    void loadShifts();

    return () => {
      active = false;
    };
  }, []);

  const refresh = () => {
    setRefreshKey((value) => value + 1);
  };

  function openDay(user: EmployeeLite, entry: DayEntry) {
    setDayTarget({
      user,
      date: entry.date,
      entry,
    });

    setDayMenuOpen(true);
  }

  function openEditShift() {
    if (!dayTarget) return;

    const { user, entry } = dayTarget;

    setShiftPrefill({
      user,
      date: entry.date,
      isDayOff: entry.isDayOff,
      note: entry.note,
      shifts: entry.shifts,
    });

    setDayMenuOpen(false);
    setShiftFormOpen(true);
  }

  function openOvertimeForDay() {
    if (!dayTarget) return;

    setOvertimePrefill({
      user: dayTarget.user,
      date: dayTarget.date,
    });

    setDayMenuOpen(false);
    setOvertimeFormOpen(true);
  }

  function openUser(user: EmployeeLite) {
    router.push(`/schedule_overview/${user.id}`);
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
        const response = await apiFetch(
          "/jabatan?page=1&limit=100"
        );

        if (!response.ok) return;

        const body = (await response.json()) as {
          data: {
            id: number;
            name: string;
          }[];
        };

        if (active) {
          setJabatan(
            body.data.map((item) => ({
              id: item.id,
              name: item.name,
            }))
          );
        }
      } catch {
      }
    }

    void loadJabatan();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = ++requestId.current;
      setLoading(true);

      const params = new URLSearchParams({
        startDate: dates[0],
        endDate: dates[dates.length - 1],
        page: String(page),
        limit: String(limit),
      });

      if (debouncedSearch) {
        params.set("search", debouncedSearch);
      }

      if (jabatanId) {
        params.set("jabatanId", jabatanId);
      }

      void (async () => {
        try {
          const response = await apiFetch(
            `/schedules?${params.toString()}`
          );

          if (!response.ok) {
            throw new Error(await readError(response));
          }

          const body = (await response.json()) as ScheduleResponse;

          if (current !== requestId.current) return;

          setRows(body.data);

          setMeta({
            total: body.meta.total,
            totalPages: body.meta.totalPages,
          });
        } catch (error) {
          if (current === requestId.current) {
            toast({
              type: "error",
              title: "Gagal memuat jadwal",
              description:
                error instanceof Error
                  ? error.message
                  : "Periksa koneksi API.",
            });
          }
        } finally {
          if (current === requestId.current) {
            setLoading(false);
          }
        }
      })();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [
    dates,
    page,
    limit,
    debouncedSearch,
    jabatanId,
    toast,
    refreshKey,
  ]);

  return (
    <section className="flex h-[calc(100dvh-152px)] min-h-[360px] flex-col gap-4">

      <div>
        <p className="ml-1 hidden text-sm text-slate-600 xl:block">
          Jadwal <b className="text-slate-800">7 hari</b> ·{" "}
          {formatDateID(dates[0], {
            day: "numeric",
            month: "short",
          })}{" "}
          – {formatDateID(dates[6])}
        </p>
      </div>

      <div className="shrink-0">
        <Toolbar
          left={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                onClick={() => {
                  setShiftPrefill(null);
                  setShiftFormOpen(true);
                }}
              >
                <CalendarPlus size={16} />
                Tugaskan Shift
              </Button>

              <Button
                variant="secondary"
                onClick={() => {
                  setOvertimePrefill(null);
                  setOvertimeFormOpen(true);
                }}
              >
                <Clock3 size={16} />
                Tugaskan Lembur
              </Button>
            </div>
          }
          right={
            <>

              <div className="relative">
                <Button
                  variant="secondary"
                  onClick={() => setFilterOpen((value) => !value)}
                  aria-expanded={filterOpen}
                  aria-haspopup="true"
                >
                  <Filter size={15} />
                  Filter

                  {hasFilter && (
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                  )}
                </Button>

                {filterOpen && (
                  <div className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">

                    <div className="mb-4 flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-800">
                        Filter Jadwal
                      </p>

                      <button
                        type="button"
                        onClick={() => setFilterOpen(false)}
                        aria-label="Tutup filter"
                        className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Tanggal Jadwal
                    </label>

                    <input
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

                    <p className="mb-3 text-[11px] text-slate-400">
                      Kalender akan menampilkan Senin–Minggu
                      pada minggu yang dipilih.
                    </p>

                    <label className="mb-1 block text-xs font-medium text-slate-600">
                      Jabatan
                    </label>

                    <select
                      value={jabatanId}
                      onChange={(event) => {
                        setJabatanId(event.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="">Semua jabatan</option>

                      {jabatan.map((item) => (
                        <option
                          key={item.id}
                          value={String(item.id)}
                        >
                          {item.name}
                        </option>
                      ))}
                    </select>

                    <div className="mt-4 flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={resetFilters}
                      >
                        Reset
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => setFilterOpen(false)}
                      >
                        Terapkan
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari pegawai..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <Button
                variant="secondary"
                onClick={refresh}
                aria-label="Muat ulang"
              >
                <RefreshCw
                  size={15}
                  className={loading ? "animate-spin" : ""}
                />
              </Button>
            </>
          }
        />
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200 bg-white [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]">

        <table
          className="w-full min-w-[1020px] border-collapse text-left text-sm"
          aria-busy={loading}
        >
          <thead className="sticky top-0 z-20 bg-blue-600 text-white">
            <tr>

              <th
                rowSpan={2}
                className="sticky left-0 z-30 w-56 min-w-56 border-b border-r border-blue-500 bg-blue-600 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white"
              >
                Nama
              </th>

              {canGoBack && (
                <th
                  rowSpan={2}
                  className="w-11 min-w-11 border-b border-r border-blue-500 bg-blue-600 px-1 text-center"
                >
                  <button
                    type="button"
                    onClick={previousWeek}
                    title="Lihat 7 hari sebelumnya"
                    aria-label="Lihat minggu sebelumnya"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white transition hover:bg-blue-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    <ChevronLeft size={20} />
                  </button>
                </th>
              )}

              {dates.map((date) => (
                <th
                  key={date}
                  className={`px-2 pb-0.5 pt-2 text-center text-[11px] font-semibold uppercase tracking-wide ${
                    date === today
                      ? "bg-blue-700 text-white"
                      : "text-white"
                  }`}
                >
                  {formatDateID(date, {
                    weekday: "long",
                  })}
                </th>
              ))}

              <th
                rowSpan={2}
                className="sticky right-0 z-30 w-11 min-w-11 border-b border-l border-blue-500 bg-blue-600 px-1 text-center"
              >
                <button
                  type="button"
                  onClick={nextWeek}
                  title="Lihat 7 hari berikutnya"
                  aria-label="Lihat minggu berikutnya"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white transition hover:bg-blue-500 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <ChevronRight size={20} />
                </button>
              </th>
            </tr>

            <tr>
              {dates.map((date) => (
                <th
                  key={date}
                  className={`border-b border-blue-700 px-2 pb-2 pt-0.5 text-center text-xs font-medium ${
                    date === today
                      ? "bg-blue-700 font-bold text-white"
                      : "text-white"
                  }`}
                >
                  {formatDateID(date, {
                    day: "numeric",
                    month: "short",
                  })}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td
                  colSpan={8 + (canGoBack ? 1 : 0)}
                  className="px-4 py-12 text-center text-sm text-slate-500"
                >
                  {loading
                    ? "Memuat jadwal..."
                    : "Tidak ada pegawai untuk ditampilkan."}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const byDate = new Map(
                  row.days.map((entry) => [entry.date, entry])
                );

                return (
                  <tr
                    key={row.user.id}
                    className="border-b border-slate-100 last:border-b-0"
                  >

                    <td className="sticky left-0 z-10 border-r border-slate-100 bg-white p-0 align-middle">
                      <button
                        type="button"
                        onClick={() => openUser(row.user)}
                        title="Lihat detail jadwal pegawai"
                        className="block w-full px-4 py-2 text-left hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500"
                      >
                        <span className="block truncate font-medium text-slate-800">
                          {row.user.nama}
                        </span>

                        <span className="block truncate text-xs text-slate-500">
                          {row.user.employeeCode}
                          {row.user.jabatan
                            ? ` · ${row.user.jabatan.name}`
                            : ""}
                        </span>
                      </button>
                    </td>

                    {canGoBack && (
                      <td className="w-11 min-w-11 border-r border-slate-100 bg-slate-50/50" />
                    )}

                    {dates.map((date) => {
                      const entry = byDate.get(date);

                      return (
                        <td
                          key={date}
                          className={`p-0 align-middle ${
                            date === today ? "bg-blue-50/40" : ""
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!entry}
                            onClick={() =>
                              entry && openDay(row.user, entry)
                            }
                            title={`Atur jadwal ${row.user.nama} · ${formatDateID(date)}`}
                            className="block w-full cursor-pointer px-1.5 py-2 text-left hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 disabled:cursor-default"
                          >
                            <ScheduleCell entry={entry} />
                          </button>
                        </td>
                      );
                    })}

                    <td className="sticky right-0 z-10 w-11 min-w-11 border-l border-slate-100 bg-slate-50/50" />
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="shrink-0">
        <Pagination
          itemLabel="pegawai"
          page={Math.min(page, meta.totalPages || 1)}
          totalPages={Math.max(meta.totalPages, 1)}
          total={meta.total}
          limit={limit}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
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
        shifts={shifts}
        onClose={() => setShiftFormOpen(false)}
        onSaved={() => {
          setShiftFormOpen(false);
          refresh();
        }}
      />

      <OvertimeFormModal
        open={overtimeFormOpen}
        prefill={overtimePrefill}
        onClose={() => setOvertimeFormOpen(false)}
        onSaved={() => {
          setOvertimeFormOpen(false);
          refresh();
        }}
      />
    </section>
  );
}
