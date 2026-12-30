import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { LeaveStatus, OvertimeStatus } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { formatDateOnly, parseDateOnly } from '../common/date-only.js';
import { CreateOvertimeDto, OvertimeSlotDto } from './dto/create-overtime.dto.js';
import { CreateBulkOvertimeDto } from './dto/create-bulk-overtime.dto.js';
import { QueryOvertimeDto } from './dto/query-overtime.dto.js';

const overtimeSelect = {
  id: true,
  date: true,
  startTime: true,
  endTime: true,
  reason: true,
  status: true,
  cancelledAt: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      employeeCode: true,
      nama: true,
      jabatan: { select: { id: true, name: true } },
    },
  },
  assignedBy: { select: { id: true, nama: true } },
} satisfies Prisma.OvertimeSelect;

type OvertimeRow = Prisma.OvertimeGetPayload<{ select: typeof overtimeSelect }>;

function present(row: OvertimeRow) {
  return { ...row, date: formatDateOnly(row.date) };
}

function toMinutes(value: string) {
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

function toInterval(startTime: string, endTime: string): [number, number] {
  const start = toMinutes(startTime);
  let end = toMinutes(endTime);
  if (end <= start) end += 24 * 60;
  return [start, end];
}

function names(list: { nama: string }[]) {
  return [...new Set(list.map((item) => item.nama))].join(', ');
}

@Injectable()
export class OvertimeService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryOvertimeDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const dateFilter: Prisma.DateTimeFilter = {};
    if (query.startDate) dateFilter.gte = parseDateOnly(query.startDate, 'startDate');
    if (query.endDate) dateFilter.lte = parseDateOnly(query.endDate, 'endDate');

    const where: Prisma.OvertimeWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.startDate || query.endDate ? { date: dateFilter } : {}),
      ...(search
        ? {
            user: {
              OR: [
                { nama: { contains: search, mode: 'insensitive' } },
                { employeeCode: { contains: search, mode: 'insensitive' } },
              ],
            },
          }
        : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.overtime.findMany({
        where,
        select: overtimeSelect,
        orderBy: [{ date: 'desc' }, { startTime: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.overtime.count({ where }),
    ]);

    return {
      data: items.map(present),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async create(dto: CreateOvertimeDto, actorId: number) {
    const { userId, ...slot } = dto;
    const [data] = await this.assign([userId], slot, actorId);
    return { message: 'Lembur berhasil ditugaskan', data };
  }

  async createBulk(dto: CreateBulkOvertimeDto, actorId: number) {
    const { userIds, ...slot } = dto;
    const data = await this.assign(userIds, slot, actorId);
    return { message: `Lembur ditugaskan ke ${data.length} pegawai`, data };
  }

  /** Semua pegawai divalidasi dulu; satu saja bermasalah maka tidak ada yang disimpan. */
  private async assign(userIds: number[], slot: OvertimeSlotDto, actorId: number) {
    const date = parseDateOnly(slot.date);

    if (slot.startTime === slot.endTime) {
      throw new BadRequestException('Jam mulai dan jam selesai tidak boleh sama');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id IN (${Prisma.join(userIds)}) ORDER BY id FOR UPDATE`;

      const users = await tx.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, nama: true, isActive: true },
      });
      if (users.length !== userIds.length) throw new NotFoundException('Pegawai tidak ditemukan');
      const inactive = users.filter((user) => !user.isActive);
      if (inactive.length > 0) {
        throw new BadRequestException(
          `Pegawai nonaktif tidak dapat ditugaskan lembur: ${names(inactive)}`,
        );
      }

      const onLeave = await tx.leaveRequest.findMany({
        where: {
          userId: { in: userIds },
          status: LeaveStatus.APPROVED,
          startDate: { lte: date },
          endDate: { gte: date },
        },
        select: { user: { select: { nama: true } } },
      });
      if (onLeave.length > 0) {
        throw new ConflictException(
          `Sedang izin pada tanggal tersebut: ${names(onLeave.map((item) => item.user))}`,
        );
      }

      const sameDay = await tx.overtime.findMany({
        where: { userId: { in: userIds }, date, status: OvertimeStatus.ASSIGNED },
        select: { startTime: true, endTime: true, user: { select: { nama: true } } },
      });
      const [start, end] = toInterval(slot.startTime, slot.endTime);
      const clashes = sameDay.filter((item) => {
        const [otherStart, otherEnd] = toInterval(item.startTime, item.endTime);
        return start < otherEnd && otherStart < end;
      });
      if (clashes.length > 0) {
        throw new ConflictException(
          `Jam lembur bertabrakan dengan lembur lain: ${names(clashes.map((item) => item.user))}`,
        );
      }

      return Promise.all(
        userIds.map((userId) =>
          tx.overtime.create({
            data: {
              userId,
              date,
              startTime: slot.startTime,
              endTime: slot.endTime,
              reason: slot.reason.trim(),
              assignedById: actorId,
            },
            select: overtimeSelect,
          }),
        ),
      );
    });

    return created.map(present);
  }

  async cancel(id: number) {
    const existing = await this.prisma.overtime.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) throw new NotFoundException('Data lembur tidak ditemukan');
    if (existing.status === OvertimeStatus.CANCELLED) {
      throw new ConflictException('Lembur sudah dibatalkan');
    }

    const overtime = await this.prisma.overtime.update({
      where: { id },
      data: { status: OvertimeStatus.CANCELLED, cancelledAt: new Date() },
      select: overtimeSelect,
    });

    return { message: 'Lembur dibatalkan', data: present(overtime) };
  }
}
