import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateJabatanDto } from './dto/create-jabatan.dto.js';
import { QueryJabatanDto } from './dto/query-jabatan.dto.js';
import { UpdateJabatanDto } from './dto/update-jabatan.dto.js';

const jabatanSelect = {
  id: true,
  name: true,
  description: true,
  scheduleTemplates: {
    select: { id: true, name: true, isActive: true },
    orderBy: { startDate: 'desc' as const },
  },
  createdAt: true,
  updatedAt: true,
  _count: { select: { users: true } },
} satisfies Prisma.JabatanSelect;

type JabatanRow = Prisma.JabatanGetPayload<{ select: typeof jabatanSelect }>;

function present({ _count, ...jabatan }: JabatanRow) {
  return { ...jabatan, userCount: _count.users };
}

@Injectable()
export class JabatanService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryJabatanDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const search = query.search?.trim();

    const where: Prisma.JabatanWhereInput = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [items, total] = await this.prisma.$transaction([
      this.prisma.jabatan.findMany({
        where,
        select: jabatanSelect,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.jabatan.count({ where }),
    ]);

    return {
      data: items.map(present),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number) {
    const jabatan = await this.prisma.jabatan.findUnique({
      where: { id },
      select: jabatanSelect,
    });
    if (!jabatan) throw new NotFoundException('Jabatan tidak ditemukan');
    return present(jabatan);
  }

  async create(dto: CreateJabatanDto) {
    const name = this.normalizeName(dto.name);
    await this.assertNameAvailable(name);

    try {
      const jabatan = await this.prisma.jabatan.create({
        data: {
          name,
          description: dto.description?.trim() || null,
        },
        select: jabatanSelect,
      });
      return { data: present(jabatan) };
    } catch (error) {
      this.handleUniqueName(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateJabatanDto) {
    await this.findOne(id);
    if (Object.keys(dto).length === 0) {
      throw new BadRequestException('Tidak ada perubahan data yang dikirim');
    }

    const data: Prisma.JabatanUpdateInput = {};
    if (dto.name !== undefined) {
      const name = this.normalizeName(dto.name);
      await this.assertNameAvailable(name, id);
      data.name = name;
    }
    if (dto.description !== undefined) {
      data.description = dto.description?.trim() || null;
    }

    try {
      const jabatan = await this.prisma.jabatan.update({
        where: { id },
        data,
        select: jabatanSelect,
      });
      return { data: present(jabatan) };
    } catch (error) {
      this.handleUniqueName(error);
      throw error;
    }
  }

  async remove(id: number) {
    const jabatan = await this.findOne(id);

    if (jabatan.scheduleTemplates.length > 0) {
      throw new ConflictException(
        `Jabatan tidak dapat dihapus karena masih memiliki template jadwal: ${jabatan.scheduleTemplates.map((item) => item.name).join(', ')}. Hapus template tersebut terlebih dahulu`,
      );
    }

    if (jabatan.userCount > 0) {
      throw new ConflictException(
        `Jabatan tidak dapat dihapus karena masih digunakan oleh ${jabatan.userCount} pegawai`,
      );
    }

    try {
      await this.prisma.jabatan.delete({ where: { id } });
      return { message: 'Jabatan berhasil dihapus' };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException('Jabatan tidak dapat dihapus karena masih terkait dengan data lain');
      }
      throw error;
    }
  }

  private normalizeName(value: string) {
    const name = value.trim().replace(/\s+/g, ' ');
    if (name.length < 2) {
      throw new BadRequestException('Nama jabatan minimal 2 karakter');
    }
    return name;
  }

  private async assertNameAvailable(name: string, exceptId?: number) {
    const existing = await this.prisma.jabatan.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Nama jabatan sudah digunakan');
  }

  private handleUniqueName(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Nama jabatan sudah digunakan');
    }
  }
}
