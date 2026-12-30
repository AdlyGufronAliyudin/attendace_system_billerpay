import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  PayloadTooLargeException,
  StreamableFile,
} from '@nestjs/common';
import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import { Prisma } from '../generated/prisma/client.js';
import { LeaveStatus, OvertimeStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { formatDateOnly, parseDateOnly, parseDateRange } from '../common/date-only.js';
import { CreateAdminLeaveDto } from './dto/create-admin-leave.dto.js';
import { CreateLeaveDto } from './dto/create-leave.dto.js';
import { QueryLeaveDto } from './dto/query-leave.dto.js';
import { ReviewLeaveDto } from './dto/review-leave.dto.js';
import {
  MAX_ATTACHMENT_BYTES,
  detectFileType,
  removeLeaveAttachment,
  resolveAttachmentPath,
  saveLeaveAttachment,
} from './leave-storage.js';
import type { UploadedFileData } from './leave-storage.js';

type Actor = { id: number; role: Role };

const MAX_LEAVE_DAYS = 31;

const leaveSelect = {
  id: true,
  type: true,
  startDate: true,
  endDate: true,
  reason: true,
  status: true,
  attachmentName: true,
  attachmentMime: true,
  attachmentSize: true,
  reviewedAt: true,
  reviewNote: true,
  createdAt: true,
  createdById: true,
  user: {
    select: {
      id: true,
      employeeCode: true,
      nama: true,
      jabatan: { select: { id: true, name: true } },
    },
  },
  reviewedBy: { select: { id: true, nama: true } },
} satisfies Prisma.LeaveRequestSelect;

type LeaveRow = Prisma.LeaveRequestGetPayload<{ select: typeof leaveSelect }>;

function present(row: LeaveRow) {
  return {
    ...row,
    startDate: formatDateOnly(row.startDate),
    endDate: formatDateOnly(row.endDate),
  };
}

function names(list: { nama: string }[]) {
  return [...new Set(list.map((item) => item.nama))].join(', ');
}

@Injectable()
export class LeaveRequestsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLeaveDto, file: UploadedFileData | undefined, actor: Actor) {
    const { start, end } = parseDateRange(dto.startDate, dto.endDate, MAX_LEAVE_DAYS);

    if (!file || !file.buffer?.length) {
      throw new BadRequestException('Bukti izin (foto atau dokumen) wajib dilampirkan');
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new PayloadTooLargeException('Ukuran bukti izin maksimal 5 MB');
    }
    const detected = detectFileType(file.buffer);
    if (!detected) {
      throw new BadRequestException('Bukti izin harus berupa file JPG, PNG, atau PDF');
    }

    const attachmentPath = await saveLeaveAttachment(file.buffer, detected.ext);
    const safeName = (file.originalname || `bukti.${detected.ext}`)
      .replace(/[\r\n\\/]+/g, '_')
      .slice(0, 200);

    try {
      const leave = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${actor.id} FOR UPDATE`;
        const overlap = await tx.leaveRequest.findFirst({
          where: {
            userId: actor.id,
            status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
            startDate: { lte: end },
            endDate: { gte: start },
          },
          select: { id: true },
        });
        if (overlap) {
          throw new ConflictException('Anda sudah memiliki pengajuan izin pada rentang tanggal tersebut');
        }

        return tx.leaveRequest.create({
          data: {
            userId: actor.id,
            type: dto.type,
            startDate: start,
            endDate: end,
            reason: dto.reason.trim(),
            attachmentPath,
            attachmentName: safeName,
            attachmentMime: detected.mime,
            attachmentSize: file.size,
          },
          select: leaveSelect,
        });
      });
      return { message: 'Pengajuan izin berhasil dikirim', data: present(leave) };
    } catch (error) {
      await removeLeaveAttachment(attachmentPath);
      throw error;
    }
  }

  async createByAdmin(dto: CreateAdminLeaveDto, actor: Actor) {
    const { start, end } = parseDateRange(dto.startDate, dto.endDate, MAX_LEAVE_DAYS);
    const reason = dto.reason.trim();
    if (reason.length < 3) throw new BadRequestException('Alasan minimal 3 karakter');
    const userIds = dto.userIds;

    const total = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id IN (${Prisma.join(userIds)}) ORDER BY id FOR UPDATE`;

      const users = await tx.user.findMany({
        where: { id: { in: userIds }, isActive: true, role: Role.PEGAWAI },
        select: { id: true },
      });
      if (users.length !== userIds.length) {
        throw new BadRequestException('Izin hanya dapat dicatat untuk pegawai aktif');
      }

      const existing = await tx.leaveRequest.findMany({
        where: {
          userId: { in: userIds },
          status: { in: [LeaveStatus.PENDING, LeaveStatus.APPROVED] },
          startDate: { lte: end },
          endDate: { gte: start },
        },
        select: { user: { select: { nama: true } } },
      });
      if (existing.length > 0) {
        throw new ConflictException(
          `Sudah ada izin atau pengajuan pada rentang tersebut: ${names(existing.map((item) => item.user))}`,
        );
      }

      const overtime = await tx.overtime.findMany({
        where: {
          userId: { in: userIds },
          status: OvertimeStatus.ASSIGNED,
          date: { gte: start, lte: end },
        },
        select: { user: { select: { nama: true } } },
      });
      if (overtime.length > 0) {
        throw new ConflictException(
          `Batalkan dulu lembur pada rentang tersebut: ${names(overtime.map((item) => item.user))}`,
        );
      }

      const result = await tx.leaveRequest.createMany({
        data: userIds.map((userId) => ({
          userId,
          type: dto.type,
          startDate: start,
          endDate: end,
          reason,
          status: LeaveStatus.APPROVED,
          createdById: actor.id,
          reviewedById: actor.id,
          reviewedAt: new Date(),
        })),
      });
      return result.count;
    });

    return { message: `Izin dicatat untuk ${total} pegawai`, data: { count: total } };
  }

  /** Hanya izin yang dicatat admin yang bisa dibatalkan; pengajuan pegawai tetap tersimpan sebagai riwayat. */
  async removeByAdmin(id: number) {
    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id },
      select: { createdById: true },
    });
    if (!leave) throw new NotFoundException('Data izin tidak ditemukan');
    if (leave.createdById === null) {
      throw new ConflictException('Izin dari pengajuan pegawai tidak dapat dihapus');
    }
    await this.prisma.leaveRequest.delete({ where: { id } });
    return { message: 'Izin dibatalkan' };
  }

  findMine(query: QueryLeaveDto, actor: Actor) {
    return this.findAll(query, actor.id);
  }

  async findAll(query: QueryLeaveDto, forcedUserId?: number) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();
    const userId = forcedUserId ?? query.userId;

    const where: Prisma.LeaveRequestWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(userId ? { userId } : {}),
      ...(query.endDate ? { startDate: { lte: parseDateOnly(query.endDate, 'endDate') } } : {}),
      ...(query.startDate ? { endDate: { gte: parseDateOnly(query.startDate, 'startDate') } } : {}),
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
      this.prisma.leaveRequest.findMany({
        where,
        select: leaveSelect,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.leaveRequest.count({ where }),
    ]);

    return {
      data: items.map(present),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number, actor: Actor) {
    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id },
      select: { ...leaveSelect },
    });
    if (!leave) throw new NotFoundException('Pengajuan izin tidak ditemukan');
    this.assertCanView(leave.user.id, actor);
    return { data: present(leave) };
  }

  async review(id: number, dto: ReviewLeaveDto, actor: Actor) {
    const note = dto.note?.trim() || null;
    if (dto.decision === 'REJECTED' && !note) {
      throw new BadRequestException('Alasan penolakan wajib diisi');
    }

    const result = await this.prisma.leaveRequest.updateMany({
      where: { id, status: LeaveStatus.PENDING },
      data: {
        status: dto.decision === 'APPROVED' ? LeaveStatus.APPROVED : LeaveStatus.REJECTED,
        reviewedById: actor.id,
        reviewedAt: new Date(),
        reviewNote: note,
      },
    });

    if (result.count === 0) {
      const exists = await this.prisma.leaveRequest.findUnique({
        where: { id },
        select: { id: true },
      });
      if (!exists) throw new NotFoundException('Pengajuan izin tidak ditemukan');
      throw new ConflictException('Pengajuan izin ini sudah diproses');
    }

    const leave = await this.prisma.leaveRequest.findUniqueOrThrow({
      where: { id },
      select: leaveSelect,
    });
    return {
      message: dto.decision === 'APPROVED' ? 'Pengajuan izin disetujui' : 'Pengajuan izin ditolak',
      data: present(leave),
    };
  }

  async getAttachment(id: number, actor: Actor) {
    const leave = await this.prisma.leaveRequest.findUnique({
      where: { id },
      select: {
        userId: true,
        attachmentPath: true,
        attachmentName: true,
        attachmentMime: true,
      },
    });
    if (!leave) throw new NotFoundException('Pengajuan izin tidak ditemukan');
    this.assertCanView(leave.userId, actor);
    const { attachmentPath, attachmentMime, attachmentName } = leave;
    if (!attachmentPath || !attachmentMime || !attachmentName) {
      throw new NotFoundException('Izin ini tidak memiliki lampiran');
    }

    let absolutePath: string;
    try {
      absolutePath = resolveAttachmentPath(attachmentPath);
      await access(absolutePath);
    } catch {
      throw new NotFoundException('File bukti izin tidak ditemukan');
    }

    return {
      file: new StreamableFile(createReadStream(absolutePath)),
      mime: attachmentMime,
      name: attachmentName,
    };
  }

  private assertCanView(ownerId: number, actor: Actor) {
    if (actor.role === Role.PEGAWAI && ownerId !== actor.id) {
      throw new ForbiddenException('Anda tidak memiliki akses ke pengajuan izin ini');
    }
  }
}
