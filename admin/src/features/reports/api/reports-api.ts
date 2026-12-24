import { apiRequest } from "@/shared/api/api-client";
import { addDays, parseISODate } from "@/shared/lib/dates";
import type { AttendanceReportResponse, AuditLogResponse, CalendarResponse, LeaderboardResponse, SummaryResponse } from "@/features/reports/types";

type ListQuery = { page: number; limit: number; search: string; startDate: string; endDate: string };

export const reportsApi = {
  attendance: (query: ListQuery & { status: string; jabatanId: string }) => apiRequest<AttendanceReportResponse>("/reports/attendance", { query }),
  leaderboard: (query: ListQuery & { jabatanId: string }) => apiRequest<LeaderboardResponse>("/reports/leaderboard", { query }),
  auditLogs: ({ startDate, endDate, ...query }: ListQuery & { role: string; action: string }) =>
    apiRequest<AuditLogResponse>("/reports/audit-logs", {
      query: { ...query, from: parseISODate(startDate).toISOString(), to: addDays(parseISODate(endDate), 1).toISOString() },
    }),
  summary: (params: URLSearchParams) => apiRequest<SummaryResponse>(`/reports/summary?${params}`),
  calendar: (params: URLSearchParams) => apiRequest<CalendarResponse>(`/reports/calendar?${params}`),
};
