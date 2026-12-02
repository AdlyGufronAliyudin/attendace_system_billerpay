import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AttendanceStatus, LeaveStatus, OvertimeStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { eachDate, formatDateOnly, parseDateRange } from '../common/date-only.js';
import type { QueryAttendanceCalendarDto } from './dto/query-attendance-calendar.dto.js';
import type { QueryAttendanceReportDto } from './dto/query-attendance-report.dto.js';
import type { QueryAuditLogDto } from './dto/query-audit-log.dto.js';
import type { QueryLeaderboardDto } from './dto/query-leaderboard.dto.js';
import type { ReportRangeDto } from './dto/report-range.dto.js';

const MAX_RANGE_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_SCORER_LIMIT = 5;
const RECENT_ACTIVITY_LIMIT = 6;

const attendanceSelect = {
  id: true,
  date: true,
  checkInAt: true,
  checkOutAt: true,
  status: true,
  lateMinutes: true,
  score: true,
  user: {
    select: {
      id: true,
      employeeCode: true,
      nama: true,
      jabatan: { select: { id: true, name: true } },
    },
  },
  shift: {
    select: {
      id: true,
      name: true,
      code: true,
      startTime: true,
      endTime: true,
      color: true,
      lateToleranceMinutes: true,
    },
  },
} satisfies Prisma.AttendanceSelect;

const auditSelect = {
  id: true,
  actorId: true,
  actorName: true,
  actorRole: true,
  action: true,
  entity: true,
  entityId: true,
  method: true,
  path: true,
  statusCode: true,
  ipAddress: true,
  createdAt: true,
} satisfies Prisma.AuditLogSelect;

function resolveRange(startDate?: string, endDate?: string) {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return parseDateRange(startDate ?? formatDateOnly(monthStart), endDate ?? formatDateOnly(monthEnd), MAX_RANGE_DAYS);
}

function paginate(page: number, limit: number, total: number) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}

function round1(value: number) {
  return Math.round(value * 10) / 10;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(query: ReportRangeDto) {
    const { start, end } = resolveRange(query.startDate, query.endDate);
    const jabatanId = query.jabatanId;
    const userRelation = jabatanId ? { user: { jabatanId } } : {};
    const attendanceWhere: Prisma.AttendanceWhereInput = { date: { gte: start, lte: end }, ...userRelation };

    const [employees, byStatus, byDate, leaves, pendingLeaves, overtime, swaps, leaderboard, recentActivities] =
      await Promise.all([
        this.prisma.user.count({
          where: { role: Role.PEGAWAI, isActive: true, ...(jabatanId ? { jabatanId } : {}) },
        }),
        this.prisma.attendance.groupBy({
          by: ['status'],
          where: attendanceWhere,
          _count: { _all: true },
          _sum: { score: true, lateMinutes: true },
        }),
        this.prisma.attendance.groupBy({
          by: ['date', 'status'],
          where: attendanceWhere,
          _count: { _all: true },
        }),
        this.prisma.leaveRequest.findMany({
          where: { startDate: { lte: end }, endDate: { gte: start }, ...userRelation },
          select: { userId: true, type: true, status: true, startDate: true, endDate: true },
        }),
        this.prisma.leaveRequest.count({ where: { status: LeaveStatus.PENDING, ...userRelation } }),
        this.prisma.overtime.count({
          where: { status: OvertimeStatus.ASSIGNED, date: { gte: start, lte: end }, ...userRelation },
        }),
        this.prisma.scheduleSwapLog.count({
          where: {
            createdAt: { gte: start, lt: new Date(end.getTime() + DAY_MS) },
            ...(jabatanId ? { OR: [{ userA: { jabatanId } }, { userB: { jabatanId } }] } : {}),
          },
        }),
        this.buildLeaderboard(start, end, jabatanId),
        this.prisma.auditLog.findMany({
          select: auditSelect,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: RECENT_ACTIVITY_LIMIT,
        }),
      ]);

    const onTime = byStatus.find((row) => row.status === AttendanceStatus.ON_TIME);
    const late = byStatus.find((row) => row.status === AttendanceStatus.LATE);
    const onTimeCount = onTime?._count._all ?? 0;
    const lateCount = late?._count._all ?? 0;
    const attendanceTotal = onTimeCount + lateCount;
    const totalScore = (onTime?._sum.score ?? 0) + (late?._sum.score ?? 0);

    const leaveByDate = new Map<string, Set<number>>();
    let approvedLeaveDays = 0;
    for (const leave of leaves) {
      if (leave.status !== LeaveStatus.APPROVED) continue;
      const from = leave.startDate > start ? leave.startDate : start;
      const to = leave.endDate < end ? leave.endDate : end;
      for (const day of eachDate(from, to)) {
        const key = formatDateOnly(day);
        const users = leaveByDate.get(key) ?? new Set<number>();
        users.add(leave.userId);
        leaveByDate.set(key, users);
      }
    }
    for (const users of leaveByDate.values()) approvedLeaveDays += users.size;

    const attendanceByDate = new Map<string, { onTime: number; late: number }>();
    for (const row of byDate) {
      const key = formatDateOnly(row.date);
      const current = attendanceByDate.get(key) ?? { onTime: 0, late: 0 };
      if (row.status === AttendanceStatus.LATE) current.late += row._count._all;
      else current.onTime += row._count._all;
      attendanceByDate.set(key, current);
    }

    const countLeave = (predicate: (leave: (typeof leaves)[number]) => boolean) => leaves.filter(predicate).length;

    return {
      range: { startDate: formatDateOnly(start), endDate: formatDateOnly(end) },
      employees: { total: employees },
      attendance: {
        total: attendanceTotal,
        onTime: onTimeCount,
        late: lateCount,
        lateMinutes: (onTime?._sum.lateMinutes ?? 0) + (late?._sum.lateMinutes ?? 0),
        totalScore,
        averageScore: attendanceTotal ? round1(totalScore / attendanceTotal) : 0,
      },
      leave: {
        total: leaves.length,
        pending: pendingLeaves,
        approved: countLeave((leave) => leave.status === LeaveStatus.APPROVED),
        rejected: countLeave((leave) => leave.status === LeaveStatus.REJECTED),
        sakit: countLeave((leave) => leave.type === 'SAKIT'),
        izin: countLeave((leave) => leave.type === 'IZIN'),
        lainnya: countLeave((leave) => leave.type === 'LAINNYA'),
        approvedDays: approvedLeaveDays,
      },
      overtime: { total: overtime },
      swaps: { total: swaps },
      trend: eachDate(start, end).map((day) => {
        const key = formatDateOnly(day);
        const attendance = attendanceByDate.get(key);
        return {
          date: key,
          onTime: attendance?.onTime ?? 0,
          late: attendance?.late ?? 0,
          leave: leaveByDate.get(key)?.size ?? 0,
        };
      }),
      topScorers: leaderboard.slice(0, TOP_SCORER_LIMIT),
      recentActivities,
    };
  }

  async attendance(query: QueryAttendanceReportDto) {
    const { start, end } = resolveRange(query.startDate, query.endDate);
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const userWhere: Prisma.UserWhereInput = {
      ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
      ...(search
        ? {
            OR: [
              { nama: { contains: search, mode: 'insensitive' } },
              { employeeCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const where: Prisma.AttendanceWhereInput = {
      date: { gte: start, lte: end },
      ...(query.status ? { status: query.status } : {}),
      ...(query.shiftId ? { shiftId: query.shiftId } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(Object.keys(userWhere).length > 0 ? { user: userWhere } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.attendance.findMany({
        where,
        select: attendanceSelect,
        orderBy: [{ date: 'desc' }, { checkInAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.attendance.count({ where }),
    ]);

    return {
      data: items.map((row) => ({ ...row, date: formatDateOnly(row.date) })),
      meta: paginate(page, limit, total),
    };
  }

  async leaderboard(query: QueryLeaderboardDto) {
    const { start, end } = resolveRange(query.startDate, query.endDate);
    const page = query.page || 1;
    const limit = query.limit || 10;
    const ranked = await this.buildLeaderboard(start, end, query.jabatanId, query.search);
    const ranking = query.userId ? ranked.filter((row) => row.user.id === query.userId) : ranked;

    return {
      range: { startDate: formatDateOnly(start), endDate: formatDateOnly(end) },
      data: ranking.slice((page - 1) * limit, page * limit),
      meta: paginate(page, limit, ranking.length),
    };
  }

  async calendar(query: QueryAttendanceCalendarDto) {
    const [year, month] = query.month.split('-').map(Number);
    const start = new Date(Date.UTC(year, month - 1, 1));
    const end = new Date(Date.UTC(year, month, 0));

    const userWhere: Prisma.UserWhereInput = {
      ...(query.userId ? { id: query.userId } : {}),
      ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
    };
    const userRelation = Object.keys(userWhere).length > 0 ? { user: userWhere } : {};
    const dateRange = { gte: start, lte: end };

    const [attendance, leaves, overtime] = await Promise.all([
      this.prisma.attendance.groupBy({
        by: ['date', 'status'],
        where: { date: dateRange, ...userRelation },
        _count: { _all: true },
        _sum: { score: true },
      }),
      this.prisma.leaveRequest.findMany({
        where: { status: LeaveStatus.APPROVED, startDate: { lte: end }, endDate: { gte: start }, ...userRelation },
        select: { userId: true, startDate: true, endDate: true },
      }),
      this.prisma.overtime.groupBy({
        by: ['date'],
        where: { status: OvertimeStatus.ASSIGNED, date: dateRange, ...userRelation },
        _count: { _all: true },
      }),
    ]);

    const attendanceByDate = new Map<string, { onTime: number; late: number; score: number }>();
    for (const row of attendance) {
      const key = formatDateOnly(row.date);
      const current = attendanceByDate.get(key) ?? { onTime: 0, late: 0, score: 0 };
      if (row.status === AttendanceStatus.LATE) current.late += row._count._all;
      else current.onTime += row._count._all;
      current.score += row._sum.score ?? 0;
      attendanceByDate.set(key, current);
    }

    const leaveByDate = new Map<string, Set<number>>();
    for (const leave of leaves) {
      const from = leave.startDate > start ? leave.startDate : start;
      const to = leave.endDate < end ? leave.endDate : end;
      for (const day of eachDate(from, to)) {
        const key = formatDateOnly(day);
        const users = leaveByDate.get(key) ?? new Set<number>();
        users.add(leave.userId);
        leaveByDate.set(key, users);
      }
    }

    const overtimeByDate = new Map(overtime.map((row) => [formatDateOnly(row.date), row._count._all]));

    return {
      month: query.month,
      days: eachDate(start, end).map((day) => {
        const key = formatDateOnly(day);
        const record = attendanceByDate.get(key);
        return {
          date: key,
          onTime: record?.onTime ?? 0,
          late: record?.late ?? 0,
          score: record?.score ?? 0,
          leave: leaveByDate.get(key)?.size ?? 0,
          overtime: overtimeByDate.get(key) ?? 0,
        };
      }),
    };
  }

  async auditLogs(query: QueryAuditLogDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const where: Prisma.AuditLogWhereInput = {
      ...(query.role ? { actorRole: query.role } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lt: new Date(query.to) } : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { actorName: { contains: search, mode: 'insensitive' } },
              { entity: { contains: search, mode: 'insensitive' } },
              { path: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        select: auditSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { data: items, meta: paginate(page, limit, total) };
  }

  private async buildLeaderboard(start: Date, end: Date, jabatanId?: number, search?: string) {
    const term = search?.trim();
    const users = await this.prisma.user.findMany({
      where: {
        role: Role.PEGAWAI,
        isActive: true,
        ...(jabatanId ? { jabatanId } : {}),
        ...(term
          ? {
              OR: [
                { nama: { contains: term, mode: 'insensitive' } },
                { employeeCode: { contains: term, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: { id: true, employeeCode: true, nama: true, jabatan: { select: { id: true, name: true } } },
    });
    if (users.length === 0) return [];

    const where: Prisma.AttendanceWhereInput = {
      userId: { in: users.map((user) => user.id) },
      date: { gte: start, lte: end },
    };
    const [totals, lates] = await Promise.all([
      this.prisma.attendance.groupBy({
        by: ['userId'],
        where,
        _count: { _all: true },
        _sum: { score: true },
      }),
      this.prisma.attendance.groupBy({
        by: ['userId'],
        where: { ...where, status: AttendanceStatus.LATE },
        _count: { _all: true },
      }),
    ]);

    const totalMap = new Map(totals.map((row) => [row.userId, { count: row._count._all, score: row._sum.score ?? 0 }]));
    const lateMap = new Map(lates.map((row) => [row.userId, row._count._all]));

    const rows = users.map((user) => {
      const total = totalMap.get(user.id);
      const attendanceCount = total?.count ?? 0;
      const totalScore = total?.score ?? 0;
      const lateCount = lateMap.get(user.id) ?? 0;
      return {
        user,
        totalScore,
        attendanceCount,
        onTimeCount: attendanceCount - lateCount,
        lateCount,
        averageScore: attendanceCount ? round1(totalScore / attendanceCount) : 0,
      };
    });

    rows.sort(
      (a, b) =>
        b.totalScore - a.totalScore ||
        b.onTimeCount - a.onTimeCount ||
        a.user.nama.localeCompare(b.user.nama, 'id'),
    );

    let rank = 0;
    let previousScore: number | null = null;
    return rows.map((row, index) => {
      if (row.totalScore !== previousScore) {
        rank = index + 1;
        previousScore = row.totalScore;
      }
      return { rank, ...row };
    });
  }
}
