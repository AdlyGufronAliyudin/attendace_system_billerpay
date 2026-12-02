"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Clock3 } from "lucide-react";
import { apiFetch } from "@/lib/auth";
import { readError } from "@/lib/api-error";
import { addDays, eachISODate, endOfMonth, formatDateID, parseISODate, startOfMonth, toISODate, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { contrastText } from "@/components/shift-schedule/types";
import type { DayEntry, EmployeeLite, ScheduleResponse } from "./types";

type Range = "week" | "month";

export function UserScheduleModal({
  open,
  user,
  refreshKey,
  onClose,
  onPickDay,
}: {
  open: boolean;
  user: EmployeeLite | null;
  refreshKey: number;
  onClose: () => void;
  onPickDay: (entry: DayEntry) => void;
}) {
  const today = todayISO();
  const [range, setRange] = useState<Range>("week");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [entries, setEntries] = useState<DayEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevUserId, setPrevUserId] = useState(user?.id);
  if (open !== prevOpen || user?.id !== prevUserId) {
    setPrevOpen(open);
    setPrevUserId(user?.id);
    if (open) {
      setRange("week");
      setMonth(todayISO().slice(0, 7));
    }
  }

  const [startDate, endDate] = useMemo(() => {
    if (range === "week") return [today, toISODate(addDays(parseISODate(today), 6))];
    const anchor = parseISODate(`${month}-01`);
    return [toISODate(startOfMonth(anchor)), toISODate(endOfMonth(anchor))];
  }, [range, month, today]);

  useEffect(() => {
    if (!open || !user) return;
    const current = ++requestId.current;
    const params = new URLSearchParams({ startDate, endDate, userId: String(user.id), page: "1", limit: "1" });
    const timer = window.setTimeout(() => {
      if (current !== requestId.current) return;
      setLoading(true);
      setError("");
      void apiFetch(`/schedules?${params.toString()}`)
        .then(async (response) => {
          if (!response.ok) throw new Error(await readError(response));
          const body = (await response.json()) as ScheduleResponse;
          if (current === requestId.current) setEntries(body.data[0]?.days ?? []);
        })
        .catch((cause) => { if (current === requestId.current) { setEntries([]); setError(cause instanceof Error ? cause.message : "Gagal memuat jadwal."); } })
        .finally(() => { if (current === requestId.current) setLoading(false); });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, user, startDate, endDate, refreshKey]);

  const rows = useMemo(() => {
    const byDate = new Map(entries.map((entry) => [entry.date, entry]));
    return eachISODate(parseISODate(startDate), parseISODate(endDate)).map((date) => ({ date, entry: byDate.get(date) }));
  }, [entries, startDate, endDate]);

  const summary = useMemo(() => {
    let work = 0, off = 0, leave = 0, overtime = 0;
    for (const { entry } of rows) {
      if (!entry) continue;
      if (entry.leave) leave += 1;
      else if (entry.isDayOff) off += 1;
      else if (entry.shifts.length > 0) work += 1;
      overtime += entry.overtimes.length;
    }
    return { work, off, leave, overtime };
  }, [rows]);

  function moveMonth(amount: number) {
    const anchor = parseISODate(`${month}-01`);
    setMonth(toISODate(new Date(anchor.getFullYear(), anchor.getMonth() + amount, 1)).slice(0, 7));
  }

  const monthTitle = parseISODate(`${month}-01`).toLocaleDateString("id-ID", { month: "long", year: "numeric" });

  return (
    <Modal
      open={open && Boolean(user)}
      onClose={onClose}
      title={user?.nama ?? "Detail Jadwal"}
      description={user ? `${user.employeeCode}${user.jabatan ? ` · ${user.jabatan.name}` : ""}` : undefined}
      width="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 text-sm" role="tablist">
            {([["week", "7 hari ke depan"], ["month", "Per bulan"]] as const).map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={range === key} onClick={() => setRange(key)} className={`rounded-md px-3 py-1.5 font-medium ${range === key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button>
            ))}
          </div>
          {range === "month" ? (
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={() => moveMonth(-1)} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
              <span className="min-w-32 text-center text-sm font-semibold capitalize text-slate-700">{monthTitle}</span>
              <Button size="sm" variant="secondary" onClick={() => moveMonth(1)} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
            </div>
          ) : (
            <span className="text-xs text-slate-500">{formatDateID(startDate, { day: "numeric", month: "short" })} – {formatDateID(endDate)}</span>
          )}
        </div>

        <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
          <span><b className="text-slate-800">{summary.work}</b> hari kerja</span>
          <span><b className="text-slate-800">{summary.off}</b> libur</span>
          <span><b className="text-slate-800">{summary.leave}</b> izin/sakit</span>
          <span><b className="text-slate-800">{summary.overtime}</b> lembur</span>
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{error}</p>}

        <div className={`max-h-[52dvh] overflow-y-auto rounded-xl border border-slate-200 [scrollbar-width:thin] ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
          <ul className="divide-y divide-slate-100">
            {rows.map(({ date, entry }) => {
              const weekday = parseISODate(date).getDay();
              return (
                <li key={date}>
                  <button type="button" disabled={!entry} onClick={() => entry && onPickDay(entry)} className={`flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-slate-50 disabled:hover:bg-transparent ${date === today ? "bg-blue-50/50" : ""}`}>
                    <span className={`w-28 shrink-0 text-xs ${weekday === 0 || weekday === 6 ? "text-red-500" : "text-slate-500"}`}>
                      <span className="block font-semibold">{formatDateID(date, { weekday: "long" })}</span>
                      <span>{formatDateID(date, { day: "numeric", month: "short" })}{date === today && " · hari ini"}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                      {!entry ? <span className="text-xs text-slate-400">{loading ? "Memuat..." : "–"}</span>
                        : entry.leave ? <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{entry.leave.type === "SAKIT" ? "Sakit" : "Izin"}</span>
                        : entry.isDayOff ? <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600">Libur</span>
                        : entry.shifts.length === 0 ? <span className="text-xs text-slate-400">Belum ada jadwal</span>
                        : entry.shifts.map((shift) => <span key={shift.id} className="rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ backgroundColor: shift.color, color: contrastText(shift.color) }}>{shift.code}<span className="ml-1 font-normal tabular-nums opacity-90">{shift.startTime}–{shift.endTime}</span></span>)}
                      {entry?.overtimes.map((overtime) => <span key={overtime.id} className="inline-flex items-center gap-1 rounded-md bg-violet-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-violet-700"><Clock3 size={11} />Lembur {overtime.startTime}–{overtime.endTime}</span>)}
                    </span>
                    {entry && <span className="hidden shrink-0 text-[10px] uppercase tracking-wide text-slate-400 sm:block">{entry.source === "ASSIGNMENT" ? "Manual" : entry.source === "TEMPLATE" ? "Template" : ""}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="text-xs text-slate-400">Klik salah satu hari untuk mengedit shift atau menugaskan lembur.</p>
      </div>
    </Modal>
  );
}
