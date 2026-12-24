import type { DateMap } from "@/features/shift-templates/components/template-schedule-editor";
import { WEEKDAYS, shiftToDraft } from "@/features/shift-templates/types";
import type { TemplateDate, TemplateDay } from "@/features/shift-templates/types";

export function daysToDrafts(days: TemplateDay[]) {
  return WEEKDAYS.map((weekday) => {
    const day = days.find((item) => item.weekday === weekday.value);
    const work = Boolean(day && !day.isDayOff && day.shifts.length > 0);
    return {
      weekday: weekday.value,
      work,
      shifts: work
        ? day!.shifts.slice(0, 1).map((entry) => shiftToDraft(entry.shift))
        : [],
    };
  });
}

export function datesToDrafts(dates: TemplateDate[]): DateMap {
  const result: DateMap = {};
  dates.forEach((item) => {
    result[item.date] = item.shifts
      .slice(0, 1)
      .map((entry) => shiftToDraft(entry.shift));
  });
  return result;
}
