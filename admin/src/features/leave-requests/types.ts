export type LeaveType = "SAKIT" | "IZIN" | "LAINNYA";
export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";

export const leaveTypeLabel: Record<LeaveType, string> = { SAKIT: "Sakit", IZIN: "Izin", LAINNYA: "Lainnya" };
export const leaveStatusLabel: Record<LeaveStatus, string> = { PENDING: "Menunggu", APPROVED: "Disetujui", REJECTED: "Ditolak" };
export const leaveStatusVariant: Record<LeaveStatus, "warning" | "success" | "danger"> = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" };

export type LeaveItem = {
  id: number;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
  status: LeaveStatus;
  /** null: izin dicatat admin tanpa lampiran. */
  attachmentName: string | null;
  attachmentMime: string | null;
  attachmentSize: number | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  createdById?: number | null;
  user: { id: number; employeeCode: string; nama: string; jabatan: { id: number; name: string } | null };
  reviewedBy: { id: number; nama: string } | null;
};

export type LeaveListResponse = {
  data: LeaveItem[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export type LeaveDecision = Exclude<LeaveStatus, "PENDING">;

const toOptions = <V extends string>(labels: Record<V, string>) =>
  (Object.entries(labels) as [V, string][]).map(([value, label]) => ({ value, label }));

export const leaveTypeOptions = toOptions(leaveTypeLabel);
export const leaveStatusOptions = toOptions(leaveStatusLabel);
