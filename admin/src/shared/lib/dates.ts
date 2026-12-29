const pad = (value: number) => String(value).padStart(2, "0");

export const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export function toISODate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDays(date: Date, amount: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export function startOfWeek(date: Date) {
  const offset = (date.getDay() + 6) % 7;
  return addDays(new Date(date.getFullYear(), date.getMonth(), date.getDate()), -offset);
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function eachISODate(start: Date, end: Date) {
  const result: string[] = [];
  for (let cursor = new Date(start); cursor <= end; cursor = addDays(cursor, 1)) {
    result.push(toISODate(cursor));
  }
  return result;
}

export function formatDateID(value: string, options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return parseISODate(value).toLocaleDateString("id-ID", options);
}

export function formatDateTimeID(value: string) {
  return new Date(value).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function formatDateRangeID(start: string, end: string) {
  return start === end ? formatDateID(start) : `${formatDateID(start)} - ${formatDateID(end)}`;
}

/** "2026-12" -> "Desember 2026". */
export function monthLabel(month: string, options: Intl.DateTimeFormatOptions = { month: "long", year: "numeric" }) {
  return parseISODate(`${month}-01`).toLocaleDateString("id-ID", options);
}

export function shiftMonth(month: string, amount: number) {
  const anchor = parseISODate(`${month}-01`);
  return toISODate(new Date(anchor.getFullYear(), anchor.getMonth() + amount, 1)).slice(0, 7);
}
