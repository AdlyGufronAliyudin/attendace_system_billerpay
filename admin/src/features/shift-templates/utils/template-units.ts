import type { ShiftDraft, TemplatePattern } from "@/features/shift-templates/types";
import { parseISODate } from "@/shared/lib/dates";
import type { FormValues } from "@/features/shift-templates/utils/template-form";
import type { DateMap, DayDraft } from "@/features/shift-templates/components/template-schedule-editor";

/** Satuan jadwal pada template: satu untuk reguler, satu per grup untuk rotasi. */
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
