import { WEEKDAYS, formatRange } from "@/features/shift-templates/types";
import type { ScheduleTemplate, ShiftDraft, TemplatePattern } from "@/features/shift-templates/types";
import { parseISODate } from "@/shared/lib/dates";
import { shiftDate } from "@/features/shift-templates/utils/template-form";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import type { DateMap, DayDraft } from "@/features/shift-templates/components/template-schedule-editor";
import type { EmployeeLite } from "@/features/schedules/types";

export type IssueLevel = "error" | "warning" | "info";
export type Issue = { level: IssueLevel; message: string;  step?: number };

export type ScheduleUnit = { key: string; label: string; days: DayDraft[]; dates: DateMap };

export function unitsOf(form: FormValues): ScheduleUnit[] {
  if (form.mode === "REGULAR") return [{ key: "regular", label: "Jadwal", days: form.days, dates: form.dates }];
  return form.groups.map((group, index) => ({ key: group.key, label: group.name.trim() || `Grup ${index + 1}`, days: group.days, dates: group.dates }));
}

function isoWeekday(date: string) {
  return ((parseISODate(date).getDay() + 6) % 7) + 1;
}

export function unitShifts(pattern: TemplatePattern, unit: ScheduleUnit, date: string): ShiftDraft[] | null {
  if (pattern === "WEEKLY") {
    const day = unit.days.find((item) => item.weekday === isoWeekday(date));
    return day?.work && day.shifts.length > 0 ? day.shifts : null;
  }
  const drafts = unit.dates[date];
  return drafts && drafts.length > 0 ? drafts : null;
}

const toMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
};

function bounds(shift: ShiftDraft): [number, number] {
  const start = toMinutes(shift.startTime);
  const end = toMinutes(shift.endTime);
  return [start, end <= start ? end + 1440 : end];
}

const describe = (shift: ShiftDraft) => `${shift.name.trim() || "Shift"} (${shift.startTime}–${shift.endTime})`;

function validTime(shift: ShiftDraft) {
  return Boolean(shift.startTime) && Boolean(shift.endTime) && shift.startTime !== shift.endTime;
}

function shiftClashes(todayShifts: ShiftDraft[], nextShifts: ShiftDraft[] | null) {
  const clashes: { kind: "overlap" | "spill"; text: string }[] = [];
  const usable = todayShifts.filter(validTime);
  for (let a = 0; a < usable.length; a += 1) {
    for (let b = a + 1; b < usable.length; b += 1) {
      const [aStart, aEnd] = bounds(usable[a]);
      const [bStart, bEnd] = bounds(usable[b]);
      if (aStart < bEnd && bStart < aEnd) clashes.push({ kind: "overlap", text: `${describe(usable[a])} bertabrakan dengan ${describe(usable[b])}` });
    }
  }
  if (nextShifts) {
    for (const shift of usable) {
      const [, end] = bounds(shift);
      if (end <= 1440) continue;
      const spill = end - 1440;
      const clash = nextShifts.filter(validTime).find((next) => toMinutes(next.startTime) < spill);
      if (clash) clashes.push({ kind: "spill", text: `${describe(shift)} berakhir ${shift.endTime} di hari berikutnya, padahal ${describe(clash)} sudah mulai` });
    }
  }
  return clashes;
}

const MAX_LISTED = 3;

function capped(items: string[]) {
  return items.length > MAX_LISTED ? `${items.slice(0, MAX_LISTED).join("; ")}; dan ${items.length - MAX_LISTED} lainnya` : items.join("; ");
}

function unitIssues(pattern: TemplatePattern, unit: ScheduleUnit, range: { start: string; end: string }, step: number | undefined, prefix: string): Issue[] {
  const overlaps: string[] = [];
  const spills: string[] = [];
  const collect = (label: string, today: ShiftDraft[] | null, next: ShiftDraft[] | null) => {
    if (!today) return;
    for (const clash of shiftClashes(today, next)) (clash.kind === "overlap" ? overlaps : spills).push(`${label}: ${clash.text}`);
  };

  if (pattern === "WEEKLY") {
    for (const weekday of WEEKDAYS) {
      const day = unit.days.find((item) => item.weekday === weekday.value);
      const nextDay = unit.days.find((item) => item.weekday === (weekday.value % 7) + 1);
      collect(weekday.label, day?.work ? day.shifts : null, nextDay?.work ? nextDay.shifts : null);
    }
  } else {
    for (const date of Object.keys(unit.dates).filter((value) => value >= range.start && value <= range.end).sort()) {
      const nextDate = shiftDate(date, 1);
      collect(date, unit.dates[date], nextDate <= range.end ? (unit.dates[nextDate] ?? null) : null);
    }
  }

  const issues: Issue[] = [];
  if (overlaps.length > 0) issues.push({ level: "error", step, message: `${prefix}Shift bertabrakan dalam satu hari — ${capped(overlaps)}.` });
  if (spills.length > 0) issues.push({ level: "warning", step, message: `${prefix}Shift lintas tengah malam menabrak jadwal hari berikutnya — ${capped(spills)}.` });
  return issues;
}

function coverageGaps(pattern: TemplatePattern, units: ScheduleUnit[], range: { start: string; end: string }) {
  if (pattern === "WEEKLY") {
    return WEEKDAYS.filter((weekday) => units.every((unit) => !unit.days.find((day) => day.weekday === weekday.value)?.work)).map((weekday) => weekday.label);
  }
  const dates = new Set(units.flatMap((unit) => Object.keys(unit.dates)));
  const gaps: string[] = [];
  for (let date = range.start; date <= range.end && gaps.length < 2000; date = shiftDate(date, 1)) {
    if (!dates.has(date)) gaps.push(date);
  }
  return gaps;
}

export type OverlapState = { status: "idle" | "loading" | "ready" | "error"; templates: ScheduleTemplate[] };

export function conflictIssues({
  form,
  range,
  employees,
  overlap,
  editing,
  stepIndexOf,
}: {
  form: FormValues;
  range: { start: string; end: string };
  employees: EmployeeLite[] | null;
  overlap: OverlapState;
  editing: ScheduleTemplate | null;
  stepIndexOf: (target: "info" | "groups" | { unitKey: string }) => number | undefined;
}): Issue[] {
  const issues: Issue[] = [];
  const units = unitsOf(form);
  const grouped = form.mode === "GROUP_ROTATION";

  for (const unit of units) {
    issues.push(...unitIssues(form.pattern, unit, range, stepIndexOf({ unitKey: unit.key }), grouped ? `${unit.label}: ` : ""));
  }

  if (grouped) {
    if (employees) {
      const assigned = new Set(form.groups.flatMap((group) => group.memberIds));
      const missing = employees.filter((employee) => !assigned.has(employee.id));
      if (missing.length > 0) {
        const names = missing.slice(0, 5).map((employee) => employee.nama).join(", ");
        issues.push({ level: "warning", step: stepIndexOf("groups"), message: `${missing.length} pegawai pada jabatan ini belum masuk grup mana pun dan tidak akan mendapat jadwal dari template ini (${names}${missing.length > 5 ? ", ..." : ""}).` });
      }
    }
    const gaps = coverageGaps(form.pattern, units, range);
    if (gaps.length > 0) {
      const text = form.pattern === "WEEKLY" ? gaps.join(", ") : `${gaps.length} tanggal, mis. ${gaps.slice(0, 3).join(", ")}`;
      issues.push({ level: "warning", message: `Tidak ada grup yang bertugas pada ${text}.` });
    }
  }

  if (overlap.status === "ready" && (!editing || editing.isActive)) {
    const clash = overlap.templates.find((item) => item.isActive && item.jabatanId === Number(form.jabatanId) && item.id !== editing?.id && item.startDate <= range.end && item.endDate >= range.start);
    if (clash) issues.push({ level: "error", step: 0, message: `Rentang tanggal bertabrakan dengan template aktif "${clash.name}" (${formatRange(clash.startDate, clash.endDate)}) pada jabatan yang sama. Ubah rentangnya atau nonaktifkan template tersebut.` });
  }
  if (overlap.status === "error") issues.push({ level: "warning", message: "Tabrakan dengan template aktif lain tidak dapat diperiksa sekarang; server tetap memeriksanya saat menyimpan." });

  return issues;
}
