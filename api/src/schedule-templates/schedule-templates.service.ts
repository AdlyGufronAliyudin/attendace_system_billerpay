import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/enums.js';
import { diffDays, formatDateOnly, parseDateOnly } from '../common/date-only.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { ShiftsService } from '../shifts/shifts.service.js';
import type { ShiftInput } from '../shifts/shifts.service.js';
import { CreateScheduleTemplateDto, MAX_TEMPLATE_GROUPS } from './dto/create-schedule-template.dto.js';
import type { TemplateModeValue, TemplatePatternValue } from './dto/create-schedule-template.dto.js';
import { QueryScheduleTemplateDto } from './dto/query-schedule-template.dto.js';
import { UpdateScheduleTemplateDto } from './dto/update-schedule-template.dto.js';
import type { TemplateDateDto, TemplateDayDto, TemplateGroupDto } from './dto/template-day.dto.js';

const MAX_TEMPLATE_DAYS = 1100;
const MAX_YEARLY_DAYS = 366;
const TX_OPTIONS = { timeout: 30_000, maxWait: 10_000 };

const shiftSelect = {
  id: true,
  name: true,
  code: true,
  startTime: true,
  endTime: true,
  color: true,
  lateToleranceMinutes: true,
  isActive: true,
} as const;

const dayShiftsInclude = {
  orderBy: { sortOrder: 'asc' as const },
  include: { shift: { select: shiftSelect } },
};

const templateInclude = {
  jabatan: { select: { id: true, name: true } },
  days: {
    where: { groupId: null },
    orderBy: { weekday: 'asc' as const },
    include: { shifts: dayShiftsInclude },
  },
  dates: {
    where: { groupId: null },
    orderBy: { date: 'asc' as const },
    include: { shifts: dayShiftsInclude },
  },
  groups: {
    orderBy: [{ sortOrder: 'asc' as const }, { id: 'asc' as const }],
    include: {
      members: {
        orderBy: { user: { nama: 'asc' as const } },
        select: {
          userId: true,
          user: { select: { id: true, employeeCode: true, nama: true, isActive: true } },
        },
      },
      days: {
        orderBy: { weekday: 'asc' as const },
        include: { shifts: dayShiftsInclude },
      },
      dates: {
        orderBy: { date: 'asc' as const },
        include: { shifts: dayShiftsInclude },
      },
    },
  },
} satisfies Prisma.ScheduleTemplateInclude;

type TemplateRow = Prisma.ScheduleTemplateGetPayload<{ include: typeof templateInclude }>;

function present(template: TemplateRow) {
  const { startDate, endDate, dates, groups, ...rest } = template;
  return {
    ...rest,
    dates: dates.map((item) => ({ ...item, date: formatDateOnly(item.date) })),
    groups: groups.map((group) => ({
      ...group,
      dates: group.dates.map((item) => ({ ...item, date: formatDateOnly(item.date) })),
    })),
    startDate: formatDateOnly(startDate),
    endDate: formatDateOnly(endDate),
    startMonth: formatDateOnly(startDate).slice(0, 7),
    endMonth: formatDateOnly(endDate).slice(0, 7),
  };
}

@Injectable()
export class ScheduleTemplatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly shifts: ShiftsService,
  ) {}

  async findAll(query: QueryScheduleTemplateDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const where: Prisma.ScheduleTemplateWhereInput = {
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
              { jabatan: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(query.status ? { isActive: query.status === 'ACTIVE' } : {}),
      ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.scheduleTemplate.findMany({
        where,
        include: templateInclude,
        orderBy: [{ isActive: 'desc' }, { startDate: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.scheduleTemplate.count({ where }),
    ]);

    return {
      data: items.map(present),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const template = await this.prisma.scheduleTemplate.findUnique({
      where: { id },
      include: templateInclude,
    });
    if (!template) throw new NotFoundException('Template jadwal tidak ditemukan');
    return present(template);
  }

  async create(dto: CreateScheduleTemplateDto) {
    const name = this.normalizeName(dto.name);
    const startDate = parseDateOnly(dto.startDate, 'Tanggal mulai');
    const endDate = parseDateOnly(dto.endDate, 'Tanggal selesai');
    const mode: TemplateModeValue = dto.mode ?? 'REGULAR';
    this.validateRange(dto.pattern, startDate, endDate);
    this.validateContent(mode, dto.pattern, startDate, endDate, dto);
    await this.assertJabatanExists(dto.jabatanId);
    await this.assertNoOverlap(dto.jabatanId, startDate, endDate);
    if (mode === 'GROUP_ROTATION') await this.assertGroupMembers(dto.jabatanId, dto.groups ?? []);

    const created = await this.prisma.$transaction(async (tx) => {
      const template = await tx.scheduleTemplate.create({
        data: {
          name,
          description: dto.description?.trim() || null,
          jabatanId: dto.jabatanId,
          pattern: dto.pattern,
          mode,
          startDate,
          endDate,
        },
        select: { id: true },
      });
      await this.writeContent(tx, template.id, mode, dto.pattern, dto);
      return tx.scheduleTemplate.findUniqueOrThrow({
        where: { id: template.id },
        include: templateInclude,
      });
    }, TX_OPTIONS);
    return { data: present(created) };
  }

  async update(id: number, dto: UpdateScheduleTemplateDto) {
    const existing = await this.findOne(id);
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Tidak ada perubahan data yang dikirim');
    }

    const jabatanId = dto.jabatanId ?? existing.jabatanId;
    const pattern = (dto.pattern ?? existing.pattern) as TemplatePatternValue;
    const mode = (dto.mode ?? existing.mode) as TemplateModeValue;
    const startDate = parseDateOnly(dto.startDate ?? existing.startDate, 'Tanggal mulai');
    const endDate = parseDateOnly(dto.endDate ?? existing.endDate, 'Tanggal selesai');
    this.validateRange(pattern, startDate, endDate);

    const rewrite =
      dto.pattern !== undefined ||
      dto.mode !== undefined ||
      dto.days !== undefined ||
      dto.dates !== undefined ||
      dto.groups !== undefined;
    if (
      !rewrite &&
      mode === 'GROUP_ROTATION' &&
      dto.jabatanId !== undefined &&
      dto.jabatanId !== existing.jabatanId
    ) {
      throw new BadRequestException(
        'Mengganti jabatan pada template rotasi grup mewajibkan pembagian grup dikirim ulang',
      );
    }
    if (rewrite) this.validateContent(mode, pattern, startDate, endDate, dto);

    if (dto.jabatanId !== undefined) await this.assertJabatanExists(dto.jabatanId);
    if (existing.isActive) await this.assertNoOverlap(jabatanId, startDate, endDate, id);
    if (rewrite && mode === 'GROUP_ROTATION') await this.assertGroupMembers(jabatanId, dto.groups ?? []);

    const data: Prisma.ScheduleTemplateUpdateInput = { pattern, mode, startDate, endDate };
    if (dto.name !== undefined) data.name = this.normalizeName(dto.name);
    if (dto.description !== undefined) data.description = dto.description?.trim() || null;
    if (dto.jabatanId !== undefined) data.jabatan = { connect: { id: dto.jabatanId } };

    const updated = await this.prisma.$transaction(async (tx) => {
      if (rewrite) {
        await tx.scheduleTemplateDay.deleteMany({ where: { templateId: id } });
        await tx.scheduleTemplateDate.deleteMany({ where: { templateId: id } });
        await tx.scheduleTemplateGroup.deleteMany({ where: { templateId: id } });
      } else if (pattern !== 'WEEKLY') {
        await tx.scheduleTemplateDate.deleteMany({
          where: { templateId: id, OR: [{ date: { lt: startDate } }, { date: { gt: endDate } }] },
        });
      }
      await tx.scheduleTemplate.update({ where: { id }, data });
      if (rewrite) await this.writeContent(tx, id, mode, pattern, dto);
      await this.shifts.deleteOrphans(tx);
      return tx.scheduleTemplate.findUniqueOrThrow({ where: { id }, include: templateInclude });
    }, TX_OPTIONS);
    return { data: present(updated) };
  }

  async updateStatus(id: number, isActive: boolean) {
    const existing = await this.findOne(id);
    if (isActive) {
      await this.assertNoOverlap(
        existing.jabatanId,
        parseDateOnly(existing.startDate),
        parseDateOnly(existing.endDate),
        id,
      );
    }
    const updated = await this.prisma.scheduleTemplate.update({
      where: { id },
      data: { isActive },
      include: templateInclude,
    });
    return { data: present(updated) };
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.$transaction(async (tx) => {
      await tx.scheduleTemplate.delete({ where: { id } });
      await this.shifts.deleteOrphans(tx);
    });
    return { message: 'Template jadwal berhasil dihapus' };
  }

  private normalizeName(value: string) {
    const name = value.trim();
    if (name.length < 2) throw new BadRequestException('Nama template minimal 2 karakter');
    return name;
  }

  private validateRange(pattern: TemplatePatternValue, startDate: Date, endDate: Date) {
    const span = diffDays(startDate, endDate) + 1;
    if (span < 1) {
      throw new BadRequestException('Tanggal awal tidak boleh melebihi tanggal akhir');
    }
    if (span > MAX_TEMPLATE_DAYS) {
      throw new BadRequestException(`Rentang template maksimal ${MAX_TEMPLATE_DAYS} hari`);
    }
    if (pattern === 'YEARLY') {
      if (span > MAX_YEARLY_DAYS || startDate.getUTCFullYear() !== endDate.getUTCFullYear()) {
        throw new BadRequestException('Pola tahunan harus berada dalam satu tahun kalender');
      }
    }
  }

  private validateContent(
    mode: TemplateModeValue,
    pattern: TemplatePatternValue,
    startDate: Date,
    endDate: Date,
    content: { days?: TemplateDayDto[]; dates?: TemplateDateDto[]; groups?: TemplateGroupDto[] },
  ) {
    if (mode === 'REGULAR') {
      if (content.groups && content.groups.length > 0) {
        throw new BadRequestException('Template reguler tidak boleh memiliki grup');
      }
      this.validateSchedule(pattern, startDate, endDate, content.days, content.dates);
      return;
    }

    if (content.days || content.dates) {
      throw new BadRequestException(
        'Template rotasi grup menyimpan jadwal di dalam grup; jangan kirim days/dates di level template',
      );
    }
    const groups = content.groups;
    if (!groups || groups.length < 2) {
      throw new BadRequestException('Template rotasi grup membutuhkan minimal 2 grup');
    }
    if (groups.length > MAX_TEMPLATE_GROUPS) {
      throw new BadRequestException(`Jumlah grup maksimal ${MAX_TEMPLATE_GROUPS}`);
    }

    const names = new Set<string>();
    const members = new Map<number, string>();
    for (const group of groups) {
      const name = group.name.trim();
      if (!name) throw new BadRequestException('Nama grup tidak boleh kosong');
      const key = name.toLowerCase();
      if (names.has(key)) throw new BadRequestException(`Nama grup "${name}" dipakai lebih dari sekali`);
      names.add(key);

      if (group.userIds.length === 0) {
        throw new BadRequestException(`Grup "${name}" belum memiliki anggota`);
      }
      for (const userId of group.userIds) {
        const other = members.get(userId);
        if (other) {
          throw new BadRequestException(
            `Pegawai #${userId} berada di dua grup sekaligus ("${other}" dan "${name}")`,
          );
        }
        members.set(userId, name);
      }

      try {
        this.validateSchedule(pattern, startDate, endDate, group.days, group.dates);
        this.assertGroupHasWorkDay(pattern, group);
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw new BadRequestException(`Grup "${name}": ${error.message}`);
        }
        throw error;
      }
    }
  }

  private assertGroupHasWorkDay(pattern: TemplatePatternValue, group: TemplateGroupDto) {
    const hasWork =
      pattern === 'WEEKLY' ? (group.days ?? []).some((day) => !day.isDayOff) : (group.dates ?? []).length > 0;
    if (!hasWork) throw new BadRequestException('belum memiliki hari masuk');
  }

  private validateSchedule(
    pattern: TemplatePatternValue,
    startDate: Date,
    endDate: Date,
    days?: TemplateDayDto[],
    dates?: TemplateDateDto[],
  ) {
    if (pattern === 'WEEKLY') {
      if (!days) throw new BadRequestException('Pola mingguan wajib mengirim 7 hari (Senin sampai Minggu)');
      this.validateWeek(days);
      return;
    }
    if (!dates) throw new BadRequestException('Pola bulanan/tahunan wajib mengirim daftar tanggal');
    const seen = new Set<string>();
    for (const item of dates) {
      const date = parseDateOnly(item.date);
      if (date < startDate || date > endDate) {
        throw new BadRequestException(`Tanggal ${item.date} berada di luar rentang berlaku template`);
      }
      if (seen.has(item.date)) {
        throw new BadRequestException(`Tanggal ${item.date} dikirim lebih dari sekali`);
      }
      seen.add(item.date);
      if (item.shifts.length === 0) {
        throw new BadRequestException(
          `Tanggal ${item.date}: isi minimal satu shift, atau biarkan sebagai libur`,
        );
      }
    }
  }

  private validateWeek(days: TemplateDayDto[]) {
    const weekdays = new Set(days.map((day) => day.weekday));
    if (days.length !== 7 || weekdays.size !== 7) {
      throw new BadRequestException('Pola mingguan harus berisi tepat 7 hari (Senin sampai Minggu)');
    }
    for (const day of days) {
      if (day.isDayOff && day.shifts.length > 0) {
        throw new BadRequestException('Hari libur tidak boleh memiliki shift');
      }
      if (!day.isDayOff && day.shifts.length === 0) {
        throw new BadRequestException('Hari masuk harus memiliki minimal satu shift');
      }
    }
  }

  private async assertGroupMembers(jabatanId: number, groups: TemplateGroupDto[]) {
    const userIds = groups.flatMap((group) => group.userIds);
    if (userIds.length === 0) return;
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, nama: true, role: true, isActive: true, jabatanId: true },
    });
    const found = new Map(users.map((user) => [user.id, user]));
    for (const userId of userIds) {
      const user = found.get(userId);
      if (!user) throw new BadRequestException(`Pegawai #${userId} tidak ditemukan`);
      if (user.role !== Role.PEGAWAI) {
        throw new BadRequestException(`${user.nama} bukan pegawai sehingga tidak bisa masuk grup`);
      }
      if (!user.isActive) throw new BadRequestException(`${user.nama} nonaktif dan tidak bisa masuk grup`);
      if (user.jabatanId !== jabatanId) {
        throw new BadRequestException(`${user.nama} tidak memiliki jabatan yang sama dengan template`);
      }
    }
  }

  private async assertJabatanExists(jabatanId: number) {
    const jabatan = await this.prisma.jabatan.findUnique({
      where: { id: jabatanId },
      select: { id: true },
    });
    if (!jabatan) throw new BadRequestException('Jabatan tidak ditemukan');
  }

  private async assertNoOverlap(
    jabatanId: number,
    startDate: Date,
    endDate: Date,
    exceptId?: number,
  ) {
    const clash = await this.prisma.scheduleTemplate.findFirst({
      where: {
        jabatanId,
        isActive: true,
        startDate: { lte: endDate },
        endDate: { gte: startDate },
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
      select: { name: true, startDate: true, endDate: true },
    });
    if (clash) {
      throw new ConflictException(
        `Rentang tanggal bertabrakan dengan template aktif "${clash.name}" (${formatDateOnly(clash.startDate)} s/d ${formatDateOnly(clash.endDate)}) pada jabatan yang sama`,
      );
    }
  }

  private async resolveShiftIds(
    tx: Prisma.TransactionClient,
    inputs: ShiftInput[],
    cache: Map<string, number>,
  ) {
    const ids: number[] = [];
    for (const input of inputs) {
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

  private async writeContent(
    tx: Prisma.TransactionClient,
    templateId: number,
    mode: TemplateModeValue,
    pattern: TemplatePatternValue,
    content: { days?: TemplateDayDto[]; dates?: TemplateDateDto[]; groups?: TemplateGroupDto[] },
  ) {
    const cache = new Map<string, number>();
    if (mode === 'REGULAR') {
      await this.writeSchedule(tx, templateId, null, pattern, content.days, content.dates, cache);
      return;
    }

    for (const [index, group] of (content.groups ?? []).entries()) {
      const created = await tx.scheduleTemplateGroup.create({
        data: {
          templateId,
          name: group.name.trim(),
          sortOrder: index,
          members: {
            create: group.userIds.map((userId) => ({ templateId, userId })),
          },
        },
        select: { id: true },
      });
      await this.writeSchedule(tx, templateId, created.id, pattern, group.days, group.dates, cache);
    }
  }

  private async writeSchedule(
    tx: Prisma.TransactionClient,
    templateId: number,
    groupId: number | null,
    pattern: TemplatePatternValue,
    days: TemplateDayDto[] | undefined,
    dates: TemplateDateDto[] | undefined,
    cache: Map<string, number>,
  ) {
    if (pattern === 'WEEKLY') {
      for (const day of [...(days ?? [])].sort((a, b) => a.weekday - b.weekday)) {
        const shiftIds = day.isDayOff ? [] : await this.resolveShiftIds(tx, day.shifts, cache);
        await tx.scheduleTemplateDay.create({
          data: {
            templateId,
            groupId,
            weekday: day.weekday,
            isDayOff: day.isDayOff,
            shifts: { create: shiftIds.map((shiftId, index) => ({ shiftId, sortOrder: index })) },
          },
        });
      }
      return;
    }
    for (const item of [...(dates ?? [])].sort((a, b) => a.date.localeCompare(b.date))) {
      const shiftIds = await this.resolveShiftIds(tx, item.shifts, cache);
      await tx.scheduleTemplateDate.create({
        data: {
          templateId,
          groupId,
          date: parseDateOnly(item.date),
          shifts: { create: shiftIds.map((shiftId, index) => ({ shiftId, sortOrder: index })) },
        },
      });
    }
  }
}
