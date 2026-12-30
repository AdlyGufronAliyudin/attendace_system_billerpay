import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { basename } from 'node:path';
import { Prisma } from '../generated/prisma/client.js';
import { LeaveStatus, OvertimeStatus, Role } from '../generated/prisma/enums.js';
import type { LeaveType } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ShiftsService } from '../shifts/shifts.service.js';
import type { ShiftInput } from '../shifts/shifts.service.js';
import {
  eachDate,
  formatDateOnly,
  parseDateOnly,
  parseDateRange,
} from '../common/date-only.js';
import { AssignScheduleDto } from './dto/assign-schedule.dto.js';
import { BulkAssignScheduleDto } from './dto/bulk-assign-schedule.dto.js';
import { QueryAssignmentDto } from './dto/query-assignment.dto.js';
import { QueryScheduleDto } from './dto/query-schedule.dto.js';
import { QuerySwapDto } from './dto/query-swap.dto.js';
import { RemoveAssignmentDto } from './dto/remove-assignment.dto.js';
import { SwapScheduleDto } from './dto/swap-schedule.dto.js';

type Actor = { id: number; role: Role };

const MAX_VIEW_DAYS = 62;
const MAX_ASSIGN_DAYS = 62;
const MAX_ASSIGN_SLOTS = 500;
const MAX_BULK_SLOTS = 366;

const shiftBriefSelect = {
  id: true,
  name: true,
  code: true,
  startTime: true,
  endTime: true,
  color: true,
  lateToleranceMinutes: true,
  isActive: true,
} satisfies Prisma.ShiftSelect;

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
  source: 'ASSIGNMENT' | 'TEMPLATE' | 'NONE';
  templateName: string | null;
  isDayOff: boolean;
  note: string | null;
  shifts: ShiftBrief[];
  leave: { id: number; type: LeaveType; byAdmin: boolean } | null;
  overtimes: { id: number; startTime: string; endTime: string }[];
};

function isoWeekday(date: Date) {
  return ((date.getUTCDay() + 6) % 7) + 1;
}

type TemplateShiftRow = { shift: ShiftBrief };
type TemplateContent = {
  days: { weekday: number; isDayOff: boolean; shifts: TemplateShiftRow[] }[];
  dates: { date: Date; shifts: TemplateShiftRow[] }[];
};

function pickTemplateDay(
  pattern: string,
  content: TemplateContent,
  date: Date,
  time: number,
): { isDayOff: boolean; shifts: ShiftBrief[] } | null {
  if (pattern === 'WEEKLY') {
    const day = content.days.find((item) => item.weekday === isoWeekday(date));
    if (!day) return null;
    return { isDayOff: day.isDayOff, shifts: day.shifts.map((item) => item.shift) };
  }
  const entry = content.dates.find((item) => item.date.getTime() === time);
  return { isDayOff: !entry, shifts: entry ? entry.shifts.map((item) => item.shift) : [] };
}

type SlotContent = { isDayOff: boolean; shiftIds: number[]; note: string | null };

@Injectable()
export class SchedulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
  ) {}

  async resolve(userIds: number[], from: Date, to: Date) {
    const result = new Map<number, DayEntry[]>();
    if (userIds.length === 0) return result;

    const [users, assignments, leaves, overtimes] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: {
          id: true,
          jabatan: {
            select: {
              scheduleTemplates: {
                where: { isActive: true, startDate: { lte: to }, endDate: { gte: from } },
                select: {
                  name: true,
                  pattern: true,
                  mode: true,
                  startDate: true,
                  endDate: true,
                  days: {
                    where: { groupId: null },
                    select: {
                      weekday: true,
                      isDayOff: true,
                      shifts: {
                        orderBy: { sortOrder: 'asc' },
                        select: { shift: { select: shiftBriefSelect } },
                      },
                    },
                  },
                  dates: {
                    where: { groupId: null, date: { gte: from, lte: to } },
                    select: {
                      date: true,
                      shifts: {
                        orderBy: { sortOrder: 'asc' },
                        select: { shift: { select: shiftBriefSelect } },
                      },
                    },
                  },
                  groups: {
                    select: {
                      members: { where: { userId: { in: userIds } }, select: { userId: true } },
                      days: {
                        select: {
                          weekday: true,
                          isDayOff: true,
                          shifts: {
                            orderBy: { sortOrder: 'asc' },
                            select: { shift: { select: shiftBriefSelect } },
                          },
                        },
                      },
                      dates: {
                        where: { date: { gte: from, lte: to } },
                        select: {
                          date: true,
                          shifts: {
                            orderBy: { sortOrder: 'asc' },
                            select: { shift: { select: shiftBriefSelect } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      }),
      this.prisma.scheduleAssignment.findMany({
        where: { userId: { in: userIds }, date: { gte: from, lte: to } },
        select: {
          userId: true,
          date: true,
          isDayOff: true,
          note: true,
          shifts: {
            orderBy: { sortOrder: 'asc' },
            select: { shift: { select: shiftBriefSelect } },
          },
        },
      }),
      this.prisma.leaveRequest.findMany({
        where: {
          userId: { in: userIds },
          status: LeaveStatus.APPROVED,
          startDate: { lte: to },
          endDate: { gte: from },
        },
        select: { id: true, userId: true, type: true, startDate: true, endDate: true, createdById: true },
      }),
      this.prisma.overtime.findMany({
        where: {
          userId: { in: userIds },
          status: OvertimeStatus.ASSIGNED,
          date: { gte: from, lte: to },
        },
        select: { id: true, userId: true, date: true, startTime: true, endTime: true },
        orderBy: { startTime: 'asc' },
      }),
    ]);

    const userMap = new Map(users.map((user) => [user.id, user]));
    const assignmentMap = new Map(
      assignments.map((item) => [`${item.userId}|${formatDateOnly(item.date)}`, item]),
    );
    const dates = eachDate(from, to);

    for (const userId of userIds) {
      const templates = userMap.get(userId)?.jabatan?.scheduleTemplates ?? [];

      const entries: DayEntry[] = dates.map((date) => {
        const dateKey = formatDateOnly(date);
        const assignment = assignmentMap.get(`${userId}|${dateKey}`);
        const time = date.getTime();

        let source: DayEntry['source'] = 'NONE';
        let isDayOff = false;
        let note: string | null = null;
        let templateName: string | null = null;
        let shifts: ShiftBrief[] = [];

        if (assignment) {
          source = 'ASSIGNMENT';
          isDayOff = assignment.isDayOff;
          note = assignment.note;
          shifts = assignment.shifts.map((item) => item.shift);
        } else {
          const template = templates.find(
            (item) => item.startDate.getTime() <= time && item.endDate.getTime() >= time,
          );
          if (template) {
            const content =
              template.mode === 'GROUP_ROTATION'
                ? template.groups.find((group) => group.members.some((member) => member.userId === userId))
                : template;
            if (content) {
              const day = pickTemplateDay(template.pattern, content, date, time);
              if (day) {
                source = 'TEMPLATE';
                templateName = template.name;
                isDayOff = day.isDayOff;
                shifts = day.shifts;
              }
            }
          }
        }

        const leave = leaves.find(
          (item) =>
            item.userId === userId &&
            item.startDate.getTime() <= time &&
            item.endDate.getTime() >= time,
        );

        return {
          date: dateKey,
          source,
          templateName,
          isDayOff,
          note,
          shifts,
          leave: leave
            ? { id: leave.id, type: leave.type, byAdmin: leave.createdById !== null }
            : null,
          overtimes: overtimes
            .filter((item) => item.userId === userId && item.date.getTime() === time)
            .map((item) => ({ id: item.id, startTime: item.startTime, endTime: item.endTime })),
        };
      });

      result.set(userId, entries);
    }

    return result;
  }

  async findAll(query: QueryScheduleDto) {
    const { start, end } = parseDateRange(query.startDate, query.endDate, MAX_VIEW_DAYS);
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const where: Prisma.UserWhereInput = {
      isActive: true,
      role: query.role ?? Role.PEGAWAI,
      ...(search
        ? {
            OR: [
              { nama: { contains: search, mode: 'insensitive' } },
              { employeeCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
      ...(query.userId ? { id: query.userId } : {}),
    };

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          employeeCode: true,
          nama: true,
          role: true,
          photoPath: true,
          jabatan: { select: { id: true, name: true } },
        },
        orderBy: [{ nama: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    const schedule = await this.resolve(users.map((user) => user.id), start, end);

    return {
      // Path file di server tidak dikirim ke klien; cukup photoKey (sama seperti modul users).
      data: users.map(({ photoPath, ...user }) => ({
        user: { ...user, photoKey: photoPath ? basename(photoPath) : null },
        days: schedule.get(user.id) ?? [],
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async listAssignments(query: QueryAssignmentDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const start = query.startDate ? parseDateOnly(query.startDate, 'Tanggal mulai') : undefined;
    const end = query.endDate ? parseDateOnly(query.endDate, 'Tanggal selesai') : undefined;
    if (start && end && start > end) {
      throw new BadRequestException('Tanggal mulai tidak boleh melebihi tanggal selesai');
    }

    const where: Prisma.ScheduleAssignmentWhereInput = {
      ...(query.userId ? { userId: query.userId } : {}),
      ...(start || end ? { date: { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } } : {}),
      user: {
        ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
        ...(search
          ? {
              OR: [
                { nama: { contains: search, mode: 'insensitive' } },
                { employeeCode: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.scheduleAssignment.findMany({
        where,
        select: {
          id: true,
          date: true,
          isDayOff: true,
          note: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              employeeCode: true,
              nama: true,
              jabatan: { select: { id: true, name: true } },
            },
          },
          createdBy: { select: { id: true, nama: true } },
          shifts: {
            orderBy: { sortOrder: 'asc' },
            select: { shift: { select: shiftBriefSelect } },
          },
        },
        orderBy: [{ date: 'desc' }, { user: { nama: 'asc' } }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.scheduleAssignment.count({ where }),
    ]);

    return {
      data: items.map((item) => ({
        id: item.id,
        date: formatDateOnly(item.date),
        isDayOff: item.isDayOff,
        note: item.note,
        updatedAt: item.updatedAt,
        user: item.user,
        createdBy: item.createdBy,
        shifts: item.shifts.map((entry) => entry.shift),
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async assign(dto: AssignScheduleDto, actor: Actor) {
    const { start, end } = parseDateRange(dto.startDate, dto.endDate, MAX_ASSIGN_DAYS);
    const existingIds = dto.shiftIds ?? [];
    this.assertSlotContent(dto.isDayOff, existingIds.length + (dto.shifts?.length ?? 0));

    const dates = eachDate(start, end);
    if (dates.length * dto.userIds.length > MAX_ASSIGN_SLOTS) {
      throw new BadRequestException(
        `Terlalu banyak jadwal sekaligus (maksimal ${MAX_ASSIGN_SLOTS} kombinasi pegawai x tanggal)`,
      );
    }

    const users = await this.prisma.user.findMany({
      where: { id: { in: dto.userIds } },
      select: { id: true, isActive: true },
    });
    if (users.length !== dto.userIds.length) {
      throw new BadRequestException('Satu atau beberapa pegawai tidak ditemukan');
    }
    if (users.some((user) => !user.isActive)) {
      throw new BadRequestException('Pegawai nonaktif tidak dapat diberi penugasan jadwal');
    }

    await this.assertActiveShifts(existingIds);

    await this.prisma.$transaction(
      async (tx) => {
        const inlineIds = dto.isDayOff
          ? []
          : await this.resolveInlineShifts(tx, dto.shifts, new Map());
        const content: SlotContent = {
          isDayOff: dto.isDayOff,
          shiftIds: dto.isDayOff ? [] : [...new Set([...existingIds, ...inlineIds])],
          note: dto.note?.trim() || null,
        };
        for (const userId of dto.userIds) {
          for (const date of dates) {
            await this.writeAssignment(tx, userId, date, content, actor.id);
          }
        }
      },
      { timeout: 30000 },
    );

    return {
      message: 'Penugasan jadwal berhasil disimpan',
      data: { userCount: dto.userIds.length, dayCount: dates.length, slotCount: dto.userIds.length * dates.length },
    };
  }

  async assignBulk(dto: BulkAssignScheduleDto, actor: Actor) {
    if (dto.slots.length > MAX_BULK_SLOTS) {
      throw new BadRequestException(`Maksimal ${MAX_BULK_SLOTS} tanggal sekaligus`);
    }

    const seen = new Set<string>();
    for (const slot of dto.slots) {
      if (seen.has(slot.date)) {
        throw new BadRequestException(`Tanggal ${slot.date} dikirim lebih dari sekali`);
      }
      seen.add(slot.date);
      this.assertSlotContent(slot.isDayOff, (slot.shiftIds?.length ?? 0) + (slot.shifts?.length ?? 0));
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, isActive: true },
    });
    if (!user) throw new BadRequestException('Pegawai tidak ditemukan');
    if (!user.isActive) {
      throw new BadRequestException('Pegawai nonaktif tidak dapat diberi penugasan jadwal');
    }

    await this.assertActiveShifts([...new Set(dto.slots.flatMap((slot) => slot.shiftIds ?? []))]);

    await this.prisma.$transaction(
      async (tx) => {
        const cache = new Map<string, number>();
        for (const slot of dto.slots) {
          const inlineIds = slot.isDayOff ? [] : await this.resolveInlineShifts(tx, slot.shifts, cache);
          const content: SlotContent = {
            isDayOff: slot.isDayOff,
            shiftIds: slot.isDayOff ? [] : [...new Set([...(slot.shiftIds ?? []), ...inlineIds])],
            note: slot.note?.trim() || null,
          };
          await this.writeAssignment(tx, dto.userId, parseDateOnly(slot.date), content, actor.id);
        }
      },
      { timeout: 60000 },
    );

    return {
      message: 'Penugasan jadwal berhasil disimpan',
      data: { userCount: 1, dayCount: dto.slots.length, slotCount: dto.slots.length },
    };
  }

  async removeAssignment(dto: RemoveAssignmentDto) {
    const date = parseDateOnly(dto.date);
    const result = await this.prisma.scheduleAssignment.deleteMany({
      where: { userId: dto.userId, date },
    });
    if (result.count === 0) {
      throw new NotFoundException('Penugasan pada tanggal tersebut tidak ditemukan');
    }
    return { message: 'Penugasan dihapus, jadwal kembali mengikuti template jabatan' };
  }

  async swap(dto: SwapScheduleDto, actor: Actor) {
    const dateA = parseDateOnly(dto.dateA, 'Tanggal A');
    const dateB = parseDateOnly(dto.dateB, 'Tanggal B');

    if (dto.userAId === dto.userBId && dto.dateA === dto.dateB) {
      throw new BadRequestException('Pilih dua jadwal yang berbeda untuk ditukar');
    }

    const ids = [...new Set([dto.userAId, dto.userBId])];
    const users = await this.prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, nama: true, isActive: true },
    });
    if (users.length !== ids.length) throw new NotFoundException('Pegawai tidak ditemukan');
    if (users.some((user) => !user.isActive)) {
      throw new BadRequestException('Pegawai nonaktif tidak dapat dilibatkan dalam tukar jadwal');
    }
    const nameOf = (id: number) => users.find((user) => user.id === id)?.nama ?? `#${id}`;

    const [scheduleA, scheduleB] = await Promise.all([
      this.resolve([dto.userAId], dateA, dateA),
      this.resolve([dto.userBId], dateB, dateB),
    ]);
    const entryA = scheduleA.get(dto.userAId)?.[0];
    const entryB = scheduleB.get(dto.userBId)?.[0];
    if (!entryA || !entryB) throw new BadRequestException('Jadwal tidak dapat dibaca');

    for (const [entry, id, label] of [
      [entryA, dto.userAId, dto.dateA],
      [entryB, dto.userBId, dto.dateB],
    ] as const) {
      if (entry.source === 'NONE') {
        throw new BadRequestException(`${nameOf(id)} belum memiliki jadwal pada ${label}`);
      }
      if (entry.leave) {
        throw new ConflictException(`${nameOf(id)} sedang izin pada ${label}`);
      }
    }

    const note = dto.note?.trim() || null;
    const toContent = (entry: DayEntry): SlotContent => ({
      isDayOff: entry.isDayOff,
      shiftIds: entry.shifts.map((shift) => shift.id),
      note: note ?? 'Hasil tukar jadwal',
    });

    const log = await this.prisma.$transaction(async (tx) => {
      await this.writeAssignment(tx, dto.userAId, dateA, toContent(entryB), actor.id);
      await this.writeAssignment(tx, dto.userBId, dateB, toContent(entryA), actor.id);
      return tx.scheduleSwapLog.create({
        data: {
          userAId: dto.userAId,
          userBId: dto.userBId,
          dateA,
          dateB,
          note,
          performedById: actor.id,
        },
        select: { id: true },
      });
    });

    return { message: 'Jadwal berhasil ditukar', data: { id: log.id } };
  }

  async listSwaps(query: QuerySwapDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const userMatch: Prisma.UserWhereInput | undefined = search
      ? {
          OR: [
            { nama: { contains: search, mode: 'insensitive' } },
            { employeeCode: { contains: search, mode: 'insensitive' } },
          ],
        }
      : undefined;
    const where: Prisma.ScheduleSwapLogWhereInput = userMatch
      ? { OR: [{ userA: userMatch }, { userB: userMatch }, { performedBy: userMatch }] }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.scheduleSwapLog.findMany({
        where,
        select: {
          id: true,
          dateA: true,
          dateB: true,
          note: true,
          createdAt: true,
          userA: { select: { id: true, employeeCode: true, nama: true } },
          userB: { select: { id: true, employeeCode: true, nama: true } },
          performedBy: { select: { id: true, nama: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.scheduleSwapLog.count({ where }),
    ]);

    return {
      data: items.map((item) => ({
        ...item,
        dateA: formatDateOnly(item.dateA),
        dateB: formatDateOnly(item.dateB),
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  private async resolveInlineShifts(
    tx: Prisma.TransactionClient,
    inputs: ShiftInput[] | undefined,
    cache: Map<string, number>,
  ) {
    const ids: number[] = [];
    for (const input of inputs ?? []) {
      const key = [
        input.name.trim(),
        input.startTime,
        input.endTime,
        input.lateToleranceMinutes ?? 0,
        (input.color ?? '').toUpperCase(),
      ].join('|');
      let id = cache.get(key);
      if (id === undefined) {
        id = await this.shifts.findOrCreate(tx, input);
        cache.set(key, id);
      }
      if (!ids.includes(id)) ids.push(id);
    }
    return ids;
  }

  private assertSlotContent(isDayOff: boolean, shiftCount: number) {
    if (isDayOff && shiftCount > 0) {
      throw new BadRequestException('Hari libur tidak boleh memiliki shift');
    }
    if (!isDayOff && shiftCount === 0) {
      throw new BadRequestException('Pilih minimal satu shift atau tandai sebagai hari libur');
    }
  }

  private async assertActiveShifts(shiftIds: number[]) {
    if (shiftIds.length === 0) return;
    const shifts = await this.prisma.shift.findMany({
      where: { id: { in: shiftIds }, isActive: true },
      select: { id: true },
    });
    if (shifts.length !== shiftIds.length) {
      throw new BadRequestException('Satu atau beberapa shift tidak ditemukan atau sudah nonaktif');
    }
  }

  private async writeAssignment(
    tx: Prisma.TransactionClient,
    userId: number,
    date: Date,
    content: SlotContent,
    actorId: number,
  ) {
    const assignment = await tx.scheduleAssignment.upsert({
      where: { userId_date: { userId, date } },
      create: {
        userId,
        date,
        isDayOff: content.isDayOff,
        note: content.note,
        createdById: actorId,
      },
      update: { isDayOff: content.isDayOff, note: content.note, createdById: actorId },
      select: { id: true },
    });

    await tx.scheduleAssignmentShift.deleteMany({ where: { assignmentId: assignment.id } });
    if (content.shiftIds.length > 0) {
      await tx.scheduleAssignmentShift.createMany({
        data: content.shiftIds.map((shiftId, index) => ({
          assignmentId: assignment.id,
          shiftId,
          sortOrder: index,
        })),
      });
    }
  }
}