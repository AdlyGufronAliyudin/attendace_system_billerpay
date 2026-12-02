import { BadRequestException } from '@nestjs/common';

export const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const DAY_MS = 24 * 60 * 60 * 1000;

export function parseDateOnly(value: string, label = 'Tanggal'): Date {
  if (!DATE_ONLY_PATTERN.test(value)) {
    throw new BadRequestException(`${label} harus berformat YYYY-MM-DD`);
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return date;
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayInTimezone(now = new Date()): Date {
  const timeZone = process.env.APP_TIMEZONE?.trim() || 'Asia/Jakarta';
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  return new Date(`${formatted}T00:00:00.000Z`);
}

export function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

export function eachDate(from: Date, to: Date): Date[] {
  const total = diffDays(from, to) + 1;
  return Array.from({ length: Math.max(total, 0) }, (_, index) => new Date(from.getTime() + index * DAY_MS));
}

export function parseDateRange(startDate: string, endDate: string, maxDays: number) {
  const start = parseDateOnly(startDate, 'Tanggal mulai');
  const end = parseDateOnly(endDate, 'Tanggal selesai');
  if (start > end) {
    throw new BadRequestException('Tanggal mulai tidak boleh melebihi tanggal selesai');
  }
  if (diffDays(start, end) + 1 > maxDays) {
    throw new BadRequestException(`Rentang tanggal maksimal ${maxDays} hari`);
  }
  return { start, end };
}
