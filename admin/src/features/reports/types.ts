export type PageMeta = { page: number; limit: number; total: number; totalPages: number };

export type EmployeeBrief = {
  id: number;
  employeeCode: string;
  nama: string;
  jabatan: { id: number; name: string } | null;
};

export type AttendanceStatus = "ON_TIME" | "LATE";

export const attendanceStatusLabel: Record<AttendanceStatus, string> = { ON_TIME: "Tepat Waktu", LATE: "Terlambat" };
export const attendanceStatusVariant: Record<AttendanceStatus, "success" | "danger"> = { ON_TIME: "success", LATE: "danger" };

export type AttendanceReportItem = {
  id: number;
  date: string;
  checkInAt: string;
  checkOutAt: string | null;
  status: AttendanceStatus;
  lateMinutes: number;
  score: number;
  user: EmployeeBrief;
  shift: { id: number; name: string; code: string; startTime: string; endTime: string; color: string; lateToleranceMinutes: number };
};

export type AttendanceReportResponse = { data: AttendanceReportItem[]; meta: PageMeta };

export type LeaderboardItem = {
  rank: number;
  user: EmployeeBrief;
  totalScore: number;
  attendanceCount: number;
  onTimeCount: number;
  lateCount: number;
  averageScore: number;
};

export type LeaderboardResponse = {
  range: { startDate: string; endDate: string };
  data: LeaderboardItem[];
  meta: PageMeta;
};

export type AuditRole = "SUPERVISOR" | "ADMIN" | "PEGAWAI";

export type AuditLogItem = {
  id: number;
  actorId: number | null;
  actorName: string;
  actorRole: AuditRole;
  action: string;
  entity: string;
  entityId: number | null;
  method: string;
  path: string;
  statusCode: number;
  ipAddress: string | null;
  createdAt: string;
};

export type AuditLogResponse = { data: AuditLogItem[]; meta: PageMeta };

export type SummaryResponse = {
  range: { startDate: string; endDate: string };
  employees: { total: number };
  attendance: { total: number; onTime: number; late: number; lateMinutes: number; totalScore: number; averageScore: number };
  leave: { total: number; pending: number; approved: number; rejected: number; sakit: number; izin: number; lainnya: number; approvedDays: number };
  overtime: { total: number };
  swaps: { total: number };
  trend: { date: string; onTime: number; late: number; leave: number }[];
  topScorers: LeaderboardItem[];
  recentActivities: AuditLogItem[];
};

export type CalendarDay = { date: string; onTime: number; late: number; score: number; leave: number; overtime: number };

export type CalendarResponse = { month: string; days: CalendarDay[] };

export const roleLabel: Record<AuditRole, string> = { SUPERVISOR: "Supervisor", ADMIN: "Admin", PEGAWAI: "Pegawai" };
export const roleVariant: Record<AuditRole, "info" | "default" | "success"> = { SUPERVISOR: "info", ADMIN: "default", PEGAWAI: "success" };

export const auditActionLabel: Record<string, string> = {
  CREATE: "Menambahkan",
  UPDATE: "Mengubah",
  DELETE: "Menghapus",
  REVIEW: "Memproses",
  CANCEL: "Membatalkan",
  STATUS: "Mengubah status",
  LOGIN: "Login",
};

export const auditEntityLabel: Record<string, string> = {
  auth: "sistem",
  users: "data pegawai",
  jabatan: "jabatan",
  "schedule-templates": "template jadwal",
  "schedules/assignments": "penugasan jadwal",
  "schedules/swaps": "tukar jadwal",
  overtime: "lembur",
  "leave-requests": "pengajuan izin",
};

export function describeAudit(item: Pick<AuditLogItem, "action" | "entity" | "entityId">) {
  if (item.action === "LOGIN") return "Login ke sistem";
  const action = auditActionLabel[item.action] ?? item.action;
  const entity = auditEntityLabel[item.entity] ?? item.entity;
  return `${action} ${entity}${item.entityId ? ` #${item.entityId}` : ""}`;
}

export function formatTimeID(value: string) {
  return new Date(value).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}
