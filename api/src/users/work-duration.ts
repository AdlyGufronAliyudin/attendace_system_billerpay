import { todayInTimezone } from '../common/date-only.js';

export function workDuration(start: Date | null, end: Date | null): string | null {
  if (!start) return null;
  const to = end ?? todayInTimezone();

  let years = to.getUTCFullYear() - start.getUTCFullYear();
  let months = to.getUTCMonth() - start.getUTCMonth();
  let days = to.getUTCDate() - start.getUTCDate();

  if (days < 0) {
    months -= 1;
    days += new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), 0)).getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return null;

  const parts = [
    years ? `${years} tahun` : '',
    months ? `${months} bulan` : '',
    days && !years ? `${days} hari` : '',
  ].filter(Boolean);
  return parts.join(' ') || '0 hari';
}
