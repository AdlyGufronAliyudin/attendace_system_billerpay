export type Shift = {
  id: number;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  description: string | null;
  lateToleranceMinutes: number;
  color: string;
  isActive: boolean;
  crossesMidnight: boolean;
  durationMinutes: number;
  createdAt: string;
  updatedAt: string;
};

export type ShiftListResponse = {
  data: Shift[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type JabatanLite = { id: number; name: string };

export type TemplateShift = {
  id: number;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  color: string;
  lateToleranceMinutes: number;
  isActive: boolean;
};

export type TemplateDayShift = { id: number; shiftId: number; sortOrder: number; shift: TemplateShift };

export type TemplateDay = {
  id: number;
  weekday: number;
  isDayOff: boolean;
  shifts: TemplateDayShift[];
};

export type TemplateDate = {
  id: number;
  date: string;
  shifts: TemplateDayShift[];
};

export type TemplatePattern = "WEEKLY" | "MONTHLY" | "YEARLY";

export type TemplateMode = "REGULAR" | "GROUP_ROTATION";

export const MODE_OPTIONS: { value: TemplateMode; label: string; hint: string }[] = [
  { value: "REGULAR", label: "Reguler", hint: "Satu jadwal yang sama berlaku untuk seluruh pegawai pada jabatan." },
  { value: "GROUP_ROTATION", label: "Rotasi Grup", hint: "Pegawai satu jabatan dibagi ke beberapa grup dengan shift berbeda, mis. sebagian shift pagi dan sebagian sore/malam." },
];

export const MAX_GROUPS = 10;

export const PATTERN_OPTIONS: { value: TemplatePattern; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Template Mingguan", hint: "Pola 7 hari yang berulang setiap minggu pada rentang tanggal." },
  { value: "MONTHLY", label: "Template Bulanan", hint: "Atur jadwal per tanggal untuk beberapa bulan ke depan." },
  { value: "YEARLY", label: "Template Tahunan", hint: "Atur jadwal per tanggal untuk satu tahun, bulan demi bulan." },
];

export type TemplateGroupMember = {
  userId: number;
  user: { id: number; employeeCode: string; nama: string; isActive: boolean };
};

export type TemplateGroup = {
  id: number;
  name: string;
  sortOrder: number;
  members: TemplateGroupMember[];
  days: TemplateDay[];
  dates: TemplateDate[];
};

export type ScheduleTemplate = {
  id: number;
  name: string;
  description: string | null;
  jabatanId: number;
  jabatan: JabatanLite;
  pattern: TemplatePattern;
  mode: TemplateMode;
  startDate: string;
  endDate: string;
  startMonth: string;
  endMonth: string;
  isActive: boolean;
  days: TemplateDay[];
  dates: TemplateDate[];
  groups: TemplateGroup[];
  createdAt: string;
  updatedAt: string;
};

export type TemplateListResponse = {
  data: ScheduleTemplate[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export const WEEKDAYS = [
  { value: 1, label: "Senin", short: "Sen" },
  { value: 2, label: "Selasa", short: "Sel" },
  { value: 3, label: "Rabu", short: "Rab" },
  { value: 4, label: "Kamis", short: "Kam" },
  { value: 5, label: "Jumat", short: "Jum" },
  { value: 6, label: "Sabtu", short: "Sab" },
  { value: 7, label: "Minggu", short: "Min" },
] as const;

export const SHIFT_COLORS = [
  "#2563EB", "#0891B2", "#059669", "#65A30D", "#CA8A04",
  "#EA580C", "#DC2626", "#DB2777", "#7C3AED", "#475569",
];

export const DEFAULT_SHIFT_COLOR = SHIFT_COLORS[0];

export function contrastText(hex: string) {
  const value = /^#[0-9a-f]{6}$/i.test(hex) ? hex : DEFAULT_SHIFT_COLOR;
  const r = parseInt(value.slice(1, 3), 16);
  const g = parseInt(value.slice(3, 5), 16);
  const b = parseInt(value.slice(5, 7), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#0f172a" : "#ffffff";
}

export function shiftBackground(colors: string[]) {
  if (colors.length === 0) return undefined;
  if (colors.length === 1) return colors[0];
  const step = 100 / colors.length;
  const stops = colors.map((color, index) => `${color} ${index * step}% ${(index + 1) * step}%`);
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export function formatTolerance(minutes: number) {
  return minutes === 0 ? "Tanpa toleransi" : `${minutes} menit`;
}

const dateFormat: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };

function parseDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function formatRange(startDate: string, endDate: string) {
  const start = parseDate(startDate).toLocaleDateString("id-ID", dateFormat);
  const end = parseDate(endDate).toLocaleDateString("id-ID", dateFormat);
  return startDate === endDate ? start : `${start} – ${end}`;
}

export function rangeSpan(startDate: string, endDate: string) {
  if (!startDate || !endDate || endDate < startDate) return null;
  const days = Math.round((parseDate(endDate).getTime() - parseDate(startDate).getTime()) / 86_400_000) + 1;
  return { days, weeks: Math.ceil(days / 7), label: formatRange(startDate, endDate) };
}

export function monthLabel(value: string) {
  const [year, month] = value.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
}

export function lastDayOfMonth(month: string) {
  const [year, value] = month.split("-").map(Number);
  return `${month}-${String(new Date(year, value, 0).getDate()).padStart(2, "0")}`;
}

export type ShiftDraft = {
  key: string;
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes: string;
  color: string;
};

let draftSequence = 0;

export function newShiftDraft(index = 0): ShiftDraft {
  draftSequence += 1;
  return { key: `draft-${draftSequence}`, name: "", startTime: "08:00", endTime: "17:00", lateToleranceMinutes: "0", color: SHIFT_COLORS[index % SHIFT_COLORS.length] };
}

export function shiftToDraft(shift: TemplateShift): ShiftDraft {
  draftSequence += 1;
  return { key: `draft-${draftSequence}`, name: shift.name, startTime: shift.startTime, endTime: shift.endTime, lateToleranceMinutes: String(shift.lateToleranceMinutes), color: shift.color };
}

export function cloneDrafts(drafts: ShiftDraft[]): ShiftDraft[] {
  return drafts.map((draft) => {
    draftSequence += 1;
    return { ...draft, key: `draft-${draftSequence}` };
  });
}

export function draftToInput(draft: ShiftDraft) {
  return { name: draft.name.trim(), startTime: draft.startTime, endTime: draft.endTime, lateToleranceMinutes: Number(draft.lateToleranceMinutes) || 0, color: draft.color };
}

export function draftMinutes(draft: Pick<ShiftDraft, "startTime" | "endTime">) {
  if (!draft.startTime || !draft.endTime || draft.startTime === draft.endTime) return 0;
  const toMin = (value: string) => { const [h, m] = value.split(":").map(Number); return h * 60 + m; };
  const start = toMin(draft.startTime);
  const end = toMin(draft.endTime);
  return end > start ? end - start : end + 1440 - start;
}

export function formatWorkMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} menit`;
  return rest === 0 ? `${hours} jam` : `${hours} jam ${rest} menit`;
}

export function draftError(draft: ShiftDraft) {
  if (draft.name.trim().length < 2) return "Nama shift minimal 2 karakter.";
  if (!draft.startTime || !draft.endTime) return "Jam mulai dan selesai wajib diisi.";
  if (draft.startTime === draft.endTime) return "Jam mulai dan jam selesai tidak boleh sama.";
  return null;
}

export type AssignmentRow = {
  id: number;
  date: string;
  isDayOff: boolean;
  note: string | null;
  updatedAt: string;
  user: { id: number; employeeCode: string; nama: string; jabatan: JabatanLite | null };
  createdBy: { id: number; nama: string };
  shifts: TemplateShift[];
};

export type AssignmentListResponse = {
  data: AssignmentRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
