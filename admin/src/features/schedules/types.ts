export type ShiftBrief = {
  id: number;
  name: string;
  code: string;
  startTime: string;
  endTime: string;
  color: string;
  lateToleranceMinutes: number;
  isActive: boolean;
};

export type DayEntry = {
  date: string;
  source: "ASSIGNMENT" | "TEMPLATE" | "NONE";
  templateName: string | null;
  isDayOff: boolean;
  note: string | null;
  shifts: ShiftBrief[];
  leave: { id: number; type: "SAKIT" | "IZIN" | "LAINNYA"; byAdmin?: boolean } | null;
  overtimes: { id: number; startTime: string; endTime: string }[];
};

export type EmployeeLite = {
  id: number;
  employeeCode: string;
  nama: string;
  jabatan?: { id: number; name: string } | null;
  /** Nama file foto profil (dari GET /schedules); null/undefined = belum ada foto. */
  photoKey?: string | null;
};

export type ScheduleRow = {
  user: EmployeeLite & { role: string };
  days: DayEntry[];
};

export type ScheduleResponse = {
  data: ScheduleRow[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type SwapLog = {
  id: number;
  dateA: string;
  dateB: string;
  note: string | null;
  createdAt: string;
  userA: { id: number; employeeCode: string; nama: string };
  userB: { id: number; employeeCode: string; nama: string };
  performedBy: { id: number; nama: string };
};

export type SwapListResponse = {
  data: SwapLog[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};


export type EmployeeAttendance = {
  id: number; date: string; checkInAt: string; checkOutAt: string | null;
  status: "ON_TIME" | "LATE"; lateMinutes: number; score: number;
  shift: Pick<ShiftBrief, "id" | "name" | "code" | "startTime" | "endTime">;
};