import type { DateMap, DayDraft } from "@/features/shift-templates/components/template-schedule-editor";
import { MAX_GROUPS, WEEKDAYS, draftError, draftMinutes, draftToInput, formatRange, lastDayOfMonth, monthLabel, rangeSpan } from "@/features/shift-templates/types";
import type { ShiftDraft, TemplateMode, TemplatePattern } from "@/features/shift-templates/types";

export type GroupDraft = {
  key: string;
  name: string;
  memberIds: number[];
  days: DayDraft[];
  dates: DateMap;
};

export type FormValues = {
  name: string;
  description: string;
  jabatanId: string;
  pattern: TemplatePattern;
  mode: TemplateMode;
  startDate: string;
  endDate: string;
  startMonth: string;
  endMonth: string;
  year: string;
  days: DayDraft[];
  dates: DateMap;
  groups: GroupDraft[];
};

export type StepId = "info" | "schedule" | "groups" | "review";
export type StepDef = { id: StepId; label: string; description?: string; groupKey?: string };

export const PRESET_DAYS = [
  { label: "7 hari ke depan", days: 7 },
  { label: "1 bulan", days: 30 },
  { label: "3 bulan", days: 91 },
  { label: "6 bulan", days: 182 },
];

export function toISO(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function shiftDate(value: string, days: number) {
  const [year, month, day] = value.split("-").map(Number);
  return toISO(new Date(year, month - 1, day + days));
}

export function currentMonth() {
  return toISO(new Date()).slice(0, 7);
}

export function addMonths(month: string, amount: number) {
  const [year, value] = month.split("-").map(Number);
  return toISO(new Date(year, value - 1 + amount, 1)).slice(0, 7);
}

export function defaultDays(): DayDraft[] {
  return WEEKDAYS.map((day) => ({ weekday: day.value, work: false, shifts: [] }));
}

let groupSequence = 0;

export function newGroupDraft(index: number): GroupDraft {
  groupSequence += 1;
  const letter = String.fromCharCode(65 + (index % 26));
  return { key: `group-${groupSequence}`, name: `Grup ${letter}`, memberIds: [], days: defaultDays(), dates: {} };
}

export function seedGroups(): GroupDraft[] {
  return [newGroupDraft(0), newGroupDraft(1)];
}

export type ScheduleSummary = { workDays: number; minutes: number; shifts: ShiftDraft[] };

export function scheduleSummary(pattern: TemplatePattern, days: DayDraft[], dates: DateMap, range: { start: string; end: string }): ScheduleSummary {
  const lists: ShiftDraft[][] = pattern === "WEEKLY"
    ? days.filter((day) => day.work).map((day) => day.shifts)
    : Object.entries(dates).filter(([date, list]) => date >= range.start && date <= range.end && list.length > 0).map(([, list]) => list);
  const drafts = lists.flat();
  const unique = new Map<string, ShiftDraft>();
  drafts.forEach((draft) => unique.set(`${draft.name.trim()}|${draft.startTime}|${draft.endTime}`, draft));
  return { workDays: lists.length, minutes: drafts.reduce((total, draft) => total + draftMinutes(draft), 0), shifts: [...unique.values()] };
}

export function emptyForm(): FormValues {
  const today = toISO(new Date());
  const month = currentMonth();
  return {
    name: "",
    description: "",
    jabatanId: "",
    pattern: "WEEKLY",
    mode: "REGULAR",
    startDate: today,
    endDate: shiftDate(today, 6),
    startMonth: month,
    endMonth: addMonths(month, 2),
    year: String(new Date().getFullYear()),
    days: defaultDays(),
    dates: {},
    groups: [],
  };
}

export function rangeOf(form: FormValues): { start: string; end: string } | null {
  if (form.pattern === "WEEKLY") return form.startDate && form.endDate ? { start: form.startDate, end: form.endDate } : null;
  if (form.pattern === "MONTHLY") return form.startMonth && form.endMonth ? { start: `${form.startMonth}-01`, end: lastDayOfMonth(form.endMonth) } : null;
  return /^\d{4}$/.test(form.year) ? { start: `${form.year}-01-01`, end: `${form.year}-12-31` } : null;
}

export function buildSteps(form: FormValues): StepDef[] {
  return [
    { id: "info", label: "Info & masa berlaku", description: "Identitas, pola, dan periode" },
    form.mode === "REGULAR"
      ? { id: "schedule", label: "Jadwal shift", description: "Pola kerja seluruh pegawai" }
      : { id: "groups", label: "Grup & penugasan", description: "Anggota dan shift tiap grup" },
    { id: "review", label: "Review", description: "Periksa lalu simpan" },
  ];
}

/** Teks ringkas masa berlaku, dipakai di ringkasan langkah 1 dan bilah konteks langkah berikutnya. */
export function periodLabel(form: FormValues): string {
  const range = rangeOf(form);
  if (!range || range.end < range.start) return "Masa berlaku belum valid";
  if (form.pattern === "MONTHLY") return form.startMonth === form.endMonth ? monthLabel(form.startMonth) : `${monthLabel(form.startMonth)} – ${monthLabel(form.endMonth)}`;
  if (form.pattern === "YEARLY") return `Tahun ${form.year}`;
  return formatRange(range.start, range.end);
}

export function rangeProblem(form: FormValues): string | null {
  const range = rangeOf(form);
  if (!range || range.end < range.start) return "Masa berlaku jadwal tidak valid: tanggal akhir tidak boleh lebih awal dari tanggal awal.";
  const span = rangeSpan(range.start, range.end);
  if (span && span.days > 1100) return "Masa berlaku maksimal 1100 hari (sekitar 3 tahun).";
  return null;
}

export function scheduleProblem(pattern: TemplatePattern, days: DayDraft[], dates: DateMap, range: { start: string; end: string }): string | null {
  const firstDraftError = (drafts: ShiftDraft[]) => drafts.map(draftError).find(Boolean) ?? null;
  if (pattern === "WEEKLY") {
    for (const day of days) {
      if (!day.work) continue;
      const label = WEEKDAYS.find((weekday) => weekday.value === day.weekday)?.label;
      const problem = day.shifts.length === 0 ? "isi minimal satu shift." : firstDraftError(day.shifts);
      if (problem) return `${label}: ${problem}`;
    }
    return days.some((day) => day.work) ? null : "Centang minimal satu hari masuk.";
  }
  const entries = Object.entries(dates).filter(([date]) => date >= range.start && date <= range.end);
  for (const [date, drafts] of entries) {
    const problem = drafts.length === 0 ? "isi minimal satu shift." : firstDraftError(drafts);
    if (problem) return `${date}: ${problem}`;
  }
  return entries.length === 0 ? "Klik tanggal pada kalender lalu isi jadwalnya." : null;
}

export function validateStep(step: StepDef, form: FormValues, groupsLoaded = true): string | null {
  if (step.id === "info") {
    if (form.name.trim().length < 2) return "Nama template minimal 2 karakter.";
    if (!form.jabatanId) return "Pilih jabatan untuk template ini.";
    return rangeProblem(form);
  }
  const invalidRange = rangeProblem(form);
  if (invalidRange) return invalidRange;
  const range = rangeOf(form)!;
  if (step.id === "schedule") return scheduleProblem(form.pattern, form.days, form.dates, range);
  if (step.id === "groups") {
    if (!groupsLoaded) return "Daftar pegawai belum selesai dimuat.";
    if (form.groups.length < 2) return "Rotasi grup membutuhkan minimal 2 grup.";
    if (form.groups.length > MAX_GROUPS) return `Jumlah grup maksimal ${MAX_GROUPS}.`;
    const names = new Set<string>();
    for (const group of form.groups) {
      const name = group.name.trim();
      if (!name) return "Nama grup tidak boleh kosong.";
      if (names.has(name.toLowerCase())) return `Nama grup "${name}" dipakai lebih dari sekali.`;
      names.add(name.toLowerCase());
      if (group.memberIds.length === 0) return `${name} belum memiliki anggota.`;
      const problem = scheduleProblem(form.pattern, group.days, group.dates, range);
      if (problem) return `${name}: ${problem}`;
    }
    return null;
  }
  return null;
}

export function buildPayload(form: FormValues): Record<string, unknown> {
  const range = rangeOf(form)!;
  const weekly = (days: DayDraft[]) => days.map((day) => ({ weekday: day.weekday, isDayOff: !day.work, shifts: day.work ? day.shifts.map(draftToInput) : [] }));
  const dated = (dates: DateMap) =>
    Object.entries(dates)
      .filter(([date]) => date >= range.start && date <= range.end)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, drafts]) => ({ date, shifts: drafts.map(draftToInput) }));
  const schedule = (days: DayDraft[], dates: DateMap) => (form.pattern === "WEEKLY" ? { days: weekly(days) } : { dates: dated(dates) });

  const base = {
    name: form.name.trim(),
    description: form.description.trim() || null,
    jabatanId: Number(form.jabatanId),
    pattern: form.pattern,
    mode: form.mode,
    startDate: range.start,
    endDate: range.end,
  };
  if (form.mode === "REGULAR") return { ...base, ...schedule(form.days, form.dates) };
  return {
    ...base,
    groups: form.groups.map((group) => ({ name: group.name.trim(), userIds: group.memberIds, ...schedule(group.days, group.dates) })),
  };
}
