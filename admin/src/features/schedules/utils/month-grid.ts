import { addDays, eachISODate, endOfMonth, parseISODate, startOfMonth, startOfWeek, toISODate } from "@/shared/lib/dates";

export function monthGrid(month: string) {
  const anchor = parseISODate(`${month}-01`);
  return eachISODate(startOfWeek(startOfMonth(anchor)), addDays(startOfWeek(endOfMonth(anchor)), 6));
}

export function shiftMonth(month: string, amount: number) {
  const anchor = parseISODate(`${month}-01`);
  return toISODate(new Date(anchor.getFullYear(), anchor.getMonth() + amount, 1)).slice(0, 7);
}

export function monthLabel(month: string, options: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }) {
  return parseISODate(`${month}-01`).toLocaleDateString("id-ID", options);
}

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

/** Membaca parameter ?month=YYYY-MM dari URL; nilai tidak valid memakai fallback. */
export function parseMonthParam(value: string | null | undefined, fallback: string) {
  return value && MONTH_PATTERN.test(value) ? value : fallback;
}

export function datesOfMonth(month: string) {
  const anchor = parseISODate(`${month}-01`);
  return eachISODate(startOfMonth(anchor), endOfMonth(anchor));
}

export function shiftMinutes(startTime: string, endTime: string) {
  const [startHour, startMinute] = startTime.split(":").map(Number);
  const [endHour, endMinute] = endTime.split(":").map(Number);
  return (((endHour * 60 + endMinute) - (startHour * 60 + startMinute)) % 1440 + 1440) % 1440;
}

export function formatHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}
