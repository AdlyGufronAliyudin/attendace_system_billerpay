"use client";

import { useCallback, useMemo, useState } from "react";
import { CalendarRange, ChevronLeft, Pencil } from "lucide-react";
import { addDays, endOfMonth, eachISODate, parseISODate, startOfMonth, startOfWeek, todayISO } from "@/shared/lib/dates";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Toolbar } from "@/shared/components/ui/toolbar";
import { BlankCell, CalendarGrid } from "@/shared/components/calendar/calendar-grid";
import { MonthNavigator } from "@/shared/components/calendar/month-navigator";
import { CalendarLegend, DayCell, isoWeekday } from "@/features/shift-templates/components/calendar-ui";
import { MODE_OPTIONS, PATTERN_OPTIONS, formatRange, rangeSpan } from "@/features/shift-templates/types";
import type { ScheduleTemplate, TemplateDayShift } from "@/features/shift-templates/types";

function monthDate(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

export function TemplateCalendar({ template, onBack, onEdit }: { template: ScheduleTemplate; onBack: () => void; onEdit: () => void }) {
  const today = todayISO();
  const first = template.startDate.slice(0, 7);
  const last = template.endDate.slice(0, 7);
  const [current, setCurrent] = useState(() => {
    const thisMonth = today.slice(0, 7);
    return thisMonth >= first && thisMonth <= last ? thisMonth : first;
  });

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
      const day = dayByWeekday.get(isoWeekday(date));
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

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <Toolbar
          left={
            <>
              <Button variant="secondary" className="size-8 !px-0" onClick={onBack} aria-label="Kembali ke Template" title="Kembali ke Template"><ChevronLeft size={16} /></Button>
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-slate-800">{template.name}</p>
                <p className="truncate text-xs text-slate-500">{template.jabatan.name}</p>
              </div>
            </>
          }
          right={<Button variant="secondary" onClick={onEdit}><Pencil size={14} />Edit Template</Button>}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
        <Badge variant={template.isActive ? "success" : "default"}>{template.isActive ? "Aktif" : "Nonaktif"}</Badge>
        <Badge variant="info">{patternLabel}</Badge>
        <Badge>{MODE_OPTIONS.find((option) => option.value === template.mode)?.label ?? template.mode}</Badge>
        <span><CalendarRange size={13} className="mr-1 inline align-[-2px] text-slate-500" />{formatRange(template.startDate, template.endDate)}{span && <span className="text-slate-500"> · {span.days} hari</span>}</span>
      </div>

      {grouped && activeGroup && (
        <div className="shrink-0 space-y-1.5">
          <div role="tablist" aria-label="Grup pegawai" className="flex flex-wrap gap-1">
            {template.groups.map((group) => (
              <button key={group.id} type="button" role="tab" aria-selected={group.id === activeGroup.id} onClick={() => setGroupId(group.id)} className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${group.id === activeGroup.id ? "bg-brand-600 text-white" : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{group.name} <span className="opacity-75">· {group.members.length}</span></button>
            ))}
          </div>
          <p className="text-xs leading-5 text-slate-500"><b className="text-slate-700">Anggota {activeGroup.name}:</b> {activeGroup.members.map((member) => `${member.user.nama}${member.user.isActive ? "" : " (nonaktif)"}`).join(", ") || "belum ada anggota"}</p>
        </div>
      )}

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
        <MonthNavigator month={current} today={today} onChange={setCurrent} min={first} max={last} />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
          <span><b className="text-slate-800">{summary.work}</b> hari kerja</span>
          <span><b className="text-slate-800">{summary.off}</b> libur</span>
          {summary.unset > 0 && <span className="text-amber-700"><b>{summary.unset}</b> belum diatur</span>}
        </div>
      </div>

      <CalendarGrid className="min-h-0 flex-1">
        {dates.map((date) => {
          if (!date.startsWith(current)) return <BlankCell key={date} />;
          const dayNumber = parseISODate(date).getDate();
          const day = scheduleOf(date);
          if (!day.inRange) return <DayCell key={date} day={dayNumber} state="outside" />;
          const hasShifts = !day.isDayOff && day.shifts.length > 0;
          return (
            <DayCell
              key={date}
              day={dayNumber}
              today={date === today}
              state={day.isDayOff ? "off" : hasShifts ? "work" : "unset"}
              shifts={day.shifts.map((item) => ({ key: item.id, name: item.shift.name, startTime: item.shift.startTime, endTime: item.shift.endTime, color: item.shift.color }))}
            />
          );
        })}
      </CalendarGrid>

      <div className="shrink-0">
        <CalendarLegend shifts={usedShifts} showUnset={summary.unset > 0}>
          <span className="text-slate-500">Kalender ini adalah pola template; penugasan manual per pegawai dapat menimpanya.</span>
        </CalendarLegend>
      </div>
      {template.description && <p className="shrink-0 text-xs leading-5 text-slate-500">{template.description}</p>}
    </div>
  );
}
