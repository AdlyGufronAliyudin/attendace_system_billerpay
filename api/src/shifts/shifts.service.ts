import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryShiftDto } from './dto/query-shift.dto.js';

const shiftSelect = {
  id: true,
  name: true,
  code: true,
  startTime: true,
  endTime: true,
  description: true,
  lateToleranceMinutes: true,
  color: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ShiftSelect;

const DEFAULT_COLOR = '#3B82F6';

export type ShiftInput = {
  name: string;
  startTime: string;
  endTime: string;
  lateToleranceMinutes?: number;
  color?: string;
};

function toMinutes(value: string) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function presentShift<T extends { startTime: string; endTime: string }>(shift: T) {
  const start = toMinutes(shift.startTime);
  const end = toMinutes(shift.endTime);
  const durationMinutes = (end - start + 24 * 60) % (24 * 60);

  return {
    ...shift,
    crossesMidnight: end < start,
    durationMinutes,
  };
}

@Injectable()
export class ShiftsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryShiftDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const where: Prisma.ShiftWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
      ...(query.status ? { isActive: query.status === 'ACTIVE' } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.shift.findMany({
        where,
        select: shiftSelect,
        orderBy: [{ isActive: 'desc' }, { name: 'asc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.shift.count({ where }),
    ]);

    return {
      data: items.map(presentShift),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const shift = await this.prisma.shift.findUnique({ where: { id }, select: shiftSelect });
    if (!shift) throw new NotFoundException('Shift tidak ditemukan');
    return presentShift(shift);
  }

  async findOrCreate(tx: Prisma.TransactionClient, input: ShiftInput): Promise<number> {
    const name = input.name.trim();
    if (!name) throw new BadRequestException('Nama shift tidak boleh kosong');
    if (input.startTime === input.endTime) {
      throw new BadRequestException(
        `Shift "${name}": jam mulai dan jam selesai tidak boleh sama. Untuk shift lintas tengah malam, gunakan jam selesai yang lebih awal.`,
      );
    }
    const lateToleranceMinutes = input.lateToleranceMinutes ?? 0;
    const color = (input.color ?? DEFAULT_COLOR).toUpperCase();

    const existing = await tx.shift.findFirst({
      where: {
        name,
        startTime: input.startTime,
        endTime: input.endTime,
        lateToleranceMinutes,
        color,
      },
      select: { id: true, isActive: true },
      orderBy: { id: 'asc' },
    });
    if (existing) {
      if (!existing.isActive) {
        await tx.shift.update({ where: { id: existing.id }, data: { isActive: true } });
      }
      return existing.id;
    }

    const created = await tx.shift.create({
      data: {
        name,
        code: await this.generateCode(tx, name),
        startTime: input.startTime,
        endTime: input.endTime,
        lateToleranceMinutes,
        color,
      },
      select: { id: true },
    });
    return created.id;
  }

  async deleteOrphans(tx: Prisma.TransactionClient) {
    await tx.shift.deleteMany({
      where: {
        templateDays: { none: {} },
        templateDateShifts: { none: {} },
        assignmentShifts: { none: {} },
      },
    });
  }

  private async generateCode(tx: Prisma.TransactionClient, name: string) {
    const words = name.toUpperCase().replace(/[^A-Z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
    let base = words.length > 1 ? words.map((word) => word[0]).join('') : (words[0] ?? 'SHIFT');
    base = base.slice(0, 4) || 'SHIFT';
    if (base.length < 2) base = `${base}X`;

    const existing = await tx.shift.findMany({
      where: { code: { startsWith: base } },
      select: { code: true },
    });
    const used = new Set(existing.map((item) => item.code));
    if (!used.has(base)) return base;
    for (let index = 2; index < 1000; index += 1) {
      const candidate = `${base}${index}`;
      if (!used.has(candidate)) return candidate;
    }
    return `${base}${Date.now().toString(36).toUpperCase()}`.slice(0, 20);
  }
}
