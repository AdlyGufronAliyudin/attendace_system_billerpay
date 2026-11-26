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
import { CreateOvertimeDto } from './dto/create-overtime.dto.js';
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
    const date = parseDateOnly(dto.date);

    if (dto.startTime === dto.endTime) {
      throw new BadRequestException('Jam mulai dan jam selesai tidak boleh sama');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      select: { id: true, nama: true, isActive: true },
    });
    if (!user) throw new NotFoundException('Pegawai tidak ditemukan');
    if (!user.isActive) {
      throw new BadRequestException('Pegawai nonaktif tidak dapat ditugaskan lembur');
    }

    const leave = await this.prisma.leaveRequest.findFirst({
      where: {
        userId: user.id,
        status: LeaveStatus.APPROVED,
        startDate: { lte: date },
        endDate: { gte: date },
      },
      select: { id: true },
    });
    if (leave) {
      throw new ConflictException(`${user.nama} sedang izin pada tanggal tersebut`);
    }

    const sameDay = await this.prisma.overtime.findMany({
      where: { userId: user.id, date, status: OvertimeStatus.ASSIGNED },
      select: { startTime: true, endTime: true },
    });
    const [start, end] = toInterval(dto.startTime, dto.endTime);
    const overlaps = sameDay.some((item) => {
      const [otherStart, otherEnd] = toInterval(item.startTime, item.endTime);
      return start < otherEnd && otherStart < end;
    });
    if (overlaps) {
      throw new ConflictException('Jam lembur bertabrakan dengan lembur lain pada tanggal yang sama');
    }

    const overtime = await this.prisma.overtime.create({
      data: {
        userId: user.id,
        date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        reason: dto.reason.trim(),
        assignedById: actorId,
      },
      select: overtimeSelect,
    });

    return { message: 'Lembur berhasil ditugaskan', data: present(overtime) };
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
