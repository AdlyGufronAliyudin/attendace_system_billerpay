"use client";

import { useCallback, useMemo, useState } from "react";
import { ArrowLeft, CalendarRange, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek, toISODate, todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { MODE_OPTIONS, PATTERN_OPTIONS, WEEKDAYS, contrastText, formatRange, rangeSpan } from "./types";
import type { ScheduleTemplate, TemplateDayShift } from "./types";

function isoWeekday(date: Date) {
  return ((date.getDay() + 6) % 7) + 1;
}

function monthDate(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function monthKey(date: Date) {
  return toISODate(date).slice(0, 7);
}

export function TemplateCalendar({ template, onBack, onEdit }: { template: ScheduleTemplate; onBack: () => void; onEdit: () => void }) {
  const today = todayISO();
  const first = template.startDate.slice(0, 7);
  const last = template.endDate.slice(0, 7);
  const [current, setCurrent] = useState(() => {
    const thisMonth = today.slice(0, 7);
    return thisMonth >= first && thisMonth <= last ? thisMonth : first;
  });

  const anchor = monthDate(current);
  const dates = useMemo(() => {
    const month = monthDate(current);
    const start = startOfWeek(startOfMonth(month));
    const end = addDays(startOfWeek(endOfMonth(month)), 6);
    return eachISODate(start, end);
  }, [current]);

  const grouped = template.mode === "GROUP_ROTATION" && template.groups.length > 0;
  const [groupId, setGroupId] = useState<number | null>(template.groups[0]?.id ?? null);
  const activeGroup = grouped ? template.groups.find((group) => group.id === groupId) ?? template.groups[0] : null;
  const content = activeGroup ?? template;

  const dayByWeekday = useMemo(() => new Map(content.days.map((day) => [day.weekday, day])), [content]);
  const dayByDate = useMemo(() => new Map(content.dates.map((item) => [item.date, item])), [content]);
  const span = rangeSpan(template.startDate, template.endDate);
  const patternLabel = PATTERN_OPTIONS.find((option) => option.value === template.pattern)?.label ?? template.pattern;

  const scheduleOf = useCallback((date: string): { inRange: boolean; isDayOff: boolean; shifts: TemplateDayShift[] } => {
    if (date < template.startDate || date > template.endDate) return { inRange: false, isDayOff: false, shifts: [] };
    if (template.pattern === "WEEKLY") {
      const day = dayByWeekday.get(isoWeekday(parseISODate(date)));
      return { inRange: true, isDayOff: Boolean(day?.isDayOff), shifts: day?.isDayOff ? [] : (day?.shifts ?? []) };
    }
    const entry = dayByDate.get(date);
    return entry ? { inRange: true, isDayOff: false, shifts: entry.shifts } : { inRange: true, isDayOff: true, shifts: [] };
  }, [template.startDate, template.endDate, template.pattern, dayByWeekday, dayByDate]);

  const usedShifts = useMemo(() => {
    const map = new Map<number, TemplateDayShift["shift"]>();
    content.days.forEach((day) => day.shifts.forEach((item) => map.set(item.shift.id, item.shift)));
    content.dates.forEach((entry) => entry.shifts.forEach((item) => map.set(item.shift.id, item.shift)));
    return [...map.values()];
  }, [content]);

  const summary = useMemo(() => {
    let work = 0;
    let off = 0;
    let unset = 0;
    dates.filter((date) => date.startsWith(current)).forEach((date) => {
      const entry = scheduleOf(date);
      if (!entry.inRange) return;
      if (entry.isDayOff) off += 1;
      else if (entry.shifts.length > 0) work += 1;
      else unset += 1;
    });
    return { work, off, unset };
  }, [dates, current, scheduleOf]);

  function move(amount: number) {
    const next = monthKey(new Date(anchor.getFullYear(), anchor.getMonth() + amount, 1));
    if (next >= first && next <= last) setCurrent(next);
  }

  const canPrev = current > first;
  const canNext = current < last;
  const title = anchor.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  const thisMonth = today.slice(0, 7);
  const todayInRange = thisMonth >= first && thisMonth <= last;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <Button variant="secondary" onClick={onBack}><ArrowLeft size={15} />Kembali ke Template</Button>
        <Button variant="secondary" onClick={onEdit}><Pencil size={14} />Edit Template</Button>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-800">{template.name}</p>
          <p className="text-xs text-slate-500">Jabatan <b className="text-slate-700">{template.jabatan.name}</b></p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-600">
          <span className="rounded-full bg-blue-50 px-2.5 py-1 font-medium text-blue-700">{patternLabel}</span>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-700">{MODE_OPTIONS.find((option) => option.value === template.mode)?.label ?? template.mode}</span>
          <span><CalendarRange size={13} className="mr-1 inline align-[-2px] text-slate-400" />{formatRange(template.startDate, template.endDate)}{span && <span className="text-slate-400"> · {span.days} hari</span>}</span>
          <span className={`rounded-full px-2.5 py-1 font-medium ${template.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{template.isActive ? "Aktif" : "Nonaktif"}</span>
        </div>
      </div>

      {grouped && activeGroup && (
        <div className="shrink-0 space-y-1.5">
          <div role="tablist" aria-label="Grup pegawai" className="flex flex-wrap gap-1">
            {template.groups.map((group) => (
              <button key={group.id} type="button" role="tab" aria-selected={group.id === activeGroup.id} onClick={() => setGroupId(group.id)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${group.id === activeGroup.id ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{group.name} <span className="opacity-75">· {group.members.length}</span></button>
            ))}
          </div>
          <p className="text-xs leading-5 text-slate-500"><b className="text-slate-700">Anggota {activeGroup.name}:</b> {activeGroup.members.map((member) => `${member.user.nama}${member.user.isActive ? "" : " (nonaktif)"}`).join(", ") || "belum ada anggota"}</p>
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span><b className="text-slate-800">{summary.work}</b> hari kerja</span>
          <span><b className="text-slate-800">{summary.off}</b> libur</span>
          {summary.unset > 0 && <span className="text-amber-700"><b>{summary.unset}</b> belum diatur</span>}
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="secondary" size="sm" onClick={() => move(-1)} disabled={!canPrev} aria-label="Bulan sebelumnya"><ChevronLeft size={15} /></Button>
          <Button variant="secondary" size="sm" onClick={() => setCurrent(thisMonth)} disabled={!todayInRange || current === thisMonth}>Bulan ini</Button>
          <Button variant="secondary" size="sm" onClick={() => move(1)} disabled={!canNext} aria-label="Bulan berikutnya"><ChevronRight size={15} /></Button>
          <span className="ml-2 min-w-36 text-sm font-semibold capitalize text-slate-700">{title}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-2 [scrollbar-width:thin]">
        <div className="grid min-w-[640px] grid-cols-7 gap-1.5">
          {WEEKDAYS.map((weekday) => <div key={weekday.value} className={`py-1 text-center text-[11px] font-semibold uppercase tracking-wide ${weekday.value >= 6 ? "text-red-500" : "text-slate-500"}`}>{weekday.label}</div>)}
          {dates.map((date) => {
            const inMonth = date.startsWith(current);
            const dayNumber = parseISODate(date).getDate();
            const isToday = date === today;
            if (!inMonth) {
              return <div key={date} className="min-h-[84px] rounded-lg border border-dashed border-slate-200 p-1.5 text-[11px] text-slate-300">{dayNumber}</div>;
            }
            const day = scheduleOf(date);
            if (!day.inRange) {
              return <div key={date} title="Di luar masa berlaku" className="min-h-[84px] rounded-lg border border-dashed border-slate-200 p-1.5 text-[11px] text-slate-300">{dayNumber}</div>;
            }
            const hasShifts = !day.isDayOff && day.shifts.length > 0;
            return (
              <div key={date} className={`relative flex min-h-[84px] flex-col overflow-hidden rounded-lg border ${isToday ? "ring-2 ring-blue-600 ring-offset-1" : ""} ${day.isDayOff ? "border-slate-300 bg-slate-200" : hasShifts ? "border-transparent" : "border-dashed border-slate-300 bg-white"}`}>
                {hasShifts && <span className="absolute inset-0 flex flex-col" aria-hidden="true">{day.shifts.map((item) => <span key={item.id} className="flex-1" style={{ backgroundColor: item.shift.color }} />)}</span>}
                <span className="relative px-1.5 pt-1"><span className={`inline-flex size-5 items-center justify-center rounded-full text-[11px] font-bold ${isToday ? "bg-blue-600 text-white" : "bg-white/85 text-slate-700"}`}>{dayNumber}</span></span>
                <span className="relative mt-auto flex flex-col gap-0.5 px-1.5 pb-1.5">
                  {day.isDayOff ? <span className="text-[11px] font-bold text-slate-600">Libur</span>
                    : hasShifts ? day.shifts.map((item) => <span key={item.id} className="leading-tight" style={{ color: contrastText(item.shift.color) }}><span className="block truncate text-[11px] font-bold">{item.shift.name}</span><span className="block text-[10px] tabular-nums opacity-90">{item.shift.startTime}–{item.shift.endTime}</span></span>)
                    : <span className="text-[11px] text-slate-400">Belum diatur</span>}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600">
        {usedShifts.map((shift) => <span key={shift.id} className="inline-flex items-center gap-1.5"><span className="size-3 rounded" style={{ backgroundColor: shift.color }} />{shift.name} <span className="tabular-nums text-slate-400">{shift.startTime}–{shift.endTime}</span></span>)}
        <span className="inline-flex items-center gap-1.5"><span className="size-3 rounded bg-slate-200 ring-1 ring-slate-300" />Libur</span>
        <span className="text-slate-400">Kalender ini adalah pola template; penugasan manual per pegawai dapat menimpanya.</span>
      </div>
      {template.description && <p className="shrink-0 text-xs leading-5 text-slate-500">{template.description}</p>}
    </div>
  );
}
