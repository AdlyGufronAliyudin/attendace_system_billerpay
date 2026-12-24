export type OvertimeItem = {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
  status: "ASSIGNED" | "CANCELLED";
  cancelledAt: string | null;
  createdAt: string;
  user: { id: number; employeeCode: string; nama: string; jabatan: { id: number; name: string } | null };
  assignedBy: { id: number; nama: string };
};

export type OvertimeListResponse = {
  data: OvertimeItem[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};
