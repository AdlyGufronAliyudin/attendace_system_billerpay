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
import { basename, extname } from 'node:path';
import { access } from 'node:fs/promises';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Role } from '../generated/prisma/enums.js';
import * as argon2 from 'argon2';
import { randomBytes } from 'node:crypto';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { QueryUserDto } from './dto/query-user.dto.js';
import { AuthService } from '../auth/auth.service.js';
import { formatDateOnly, parseDateOnly } from '../common/date-only.js';
import {
  MAX_ATTACHMENT_BYTES,
  detectFileType,
  removeLeaveAttachment,
  resolveAttachmentPath,
} from '../leave-requests/leave-storage.js';
import type { UploadedFileData } from '../leave-requests/leave-storage.js';
import { CreateUserDocumentDto } from './dto/create-user-document.dto.js';
import { ProfileFieldsDto } from './dto/profile-fields.dto.js';
import { saveUserDocument, saveUserPhoto } from './user-document-storage.js';
import { workDuration } from './work-duration.js';

type Actor = { id: number; role: Role };

const MAX_DOCUMENTS_PER_USER = 20;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const profileSelect = {
  nik: true,
  noHp: true,
  pendidikan: true,
  alamat: true,
  provinsi: true,
  kabupaten: true,
  kecamatan: true,
  desa: true,
  wilayahKode: true,
  rt: true,
  rw: true,
  domisiliSamaKtp: true,
  domisiliAlamat: true,
  domisiliProvinsi: true,
  domisiliKabupaten: true,
  domisiliKecamatan: true,
  domisiliDesa: true,
  domisiliWilayahKode: true,
  domisiliRt: true,
  domisiliRw: true,
  tanggalMasuk: true,
  tanggalResign: true,
} satisfies Prisma.UserProfileSelect;

const documentSelect = {
  id: true,
  type: true,
  originalName: true,
  mime: true,
  size: true,
  createdAt: true,
} satisfies Prisma.UserDocumentSelect;

const textFields = [
  'noHp',
  'pendidikan',
  'alamat',
  'provinsi',
  'kabupaten',
  'kecamatan',
  'desa',
  'wilayahKode',
  'rt',
  'rw',
] as const;

const domisiliFields = [
  'domisiliAlamat',
  'domisiliProvinsi',
  'domisiliKabupaten',
  'domisiliKecamatan',
  'domisiliDesa',
  'domisiliWilayahKode',
  'domisiliRt',
  'domisiliRw',
] as const;

const userSelect = {
  id: true,
  employeeCode: true,
  username: true,
  nama: true,
  photoPath: true,
  role: true,
  jabatanId: true,
  jabatan: { select: { id: true, name: true } },
  isActive: true,
  createdAt: true,
  updatedAt: true,
  profile: { select: profileSelect },
} satisfies Prisma.UserSelect;

const userDetailSelect = {
  ...userSelect,
  documents: { select: documentSelect, orderBy: { createdAt: 'desc' } },
} satisfies Prisma.UserSelect;

type ProfileRow = Prisma.UserProfileGetPayload<{ select: typeof profileSelect }>;

function presentProfile(profile: ProfileRow | null) {
  if (!profile) return null;
  return {
    ...profile,
    tanggalMasuk: profile.tanggalMasuk ? formatDateOnly(profile.tanggalMasuk) : null,
    tanggalResign: profile.tanggalResign ? formatDateOnly(profile.tanggalResign) : null,
    lamaKerja: workDuration(profile.tanggalMasuk, profile.tanggalResign),
  };
}

// Path file di server tidak dikirim ke klien; photoKey berubah setiap foto diganti.
function present<T extends { profile: ProfileRow | null; photoPath: string | null }>(user: T) {
  const { photoPath, ...rest } = user;
  return {
    ...rest,
    photoKey: photoPath ? basename(photoPath) : null,
    profile: presentProfile(user.profile),
  };
}

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
  ) {}

  async findAll(query: QueryUserDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const where: Prisma.UserWhereInput = {
      ...(query.search?.trim()
        ? {
            OR: [
              { nama: { contains: query.search.trim(), mode: 'insensitive' } },
              { username: { contains: query.search.trim(), mode: 'insensitive' } },
              { employeeCode: { contains: query.search.trim(), mode: 'insensitive' } },
              { profile: { nik: { contains: query.search.trim() } } },
            ],
          }
        : {}),
      ...(query.role ? { role: query.role } : {}),
      ...(query.status ? { isActive: query.status === 'ACTIVE' } : {}),
      ...(query.jabatanId ? { jabatanId: query.jabatanId } : {}),
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: userSelect,
        orderBy: [{ nama: 'asc' }, { id: 'desc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: items.map(present),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: userDetailSelect,
    });

    if (!user) throw new NotFoundException('Pegawai tidak ditemukan');
    return present(user);
  }

  async create(dto: CreateUserDto, actor: Actor) {
    if (dto.role === Role.SUPERVISOR && actor.role !== Role.SUPERVISOR) {
      throw new ForbiddenException('Hanya Supervisor yang dapat membuat akun Supervisor');
    }

    const username = this.normalizeUsername(dto.username);
    const employeeCode = this.normalizeEmployeeCode(dto.employeeCode);
    await this.assertUnique({ username, employeeCode, nik: dto.nik });
    this.assertTenure(dto.tanggalMasuk, dto.tanggalResign);
    if (dto.jabatanId) await this.assertJabatanExists(dto.jabatanId);

    const generatedPassword = dto.password ? null : randomBytes(18).toString('base64url');
    const passwordToHash = dto.password ?? generatedPassword!;
    const passwordHash = await argon2.hash(passwordToHash, {
      type: argon2.argon2id,
    });

    try {
      const user = await this.prisma.user.create({
        data: {
          employeeCode,
          username,
          nama: dto.nama.trim(),
          role: dto.role,
          jabatanId: dto.jabatanId ?? null,
          passwordHash,
          profile: { create: { nik: dto.nik, ...this.buildProfileData(dto) } },
        },
        select: userSelect,
      });

      return {
        data: present(user),
        temporaryPassword: generatedPassword,
        passwordWasGenerated: generatedPassword !== null,
      };
    } catch (error) {
      this.handleUnique(error);
      throw error;
    }
  }

  async update(id: number, dto: UpdateUserDto, actor: Actor) {
    const existing = await this.findOne(id);
    this.assertCanManageTarget(actor, existing.role);

    if (dto.role === Role.SUPERVISOR && actor.role !== Role.SUPERVISOR) {
      throw new ForbiddenException('Hanya Supervisor yang dapat menetapkan role Supervisor');
    }

    const data: Prisma.UserUpdateInput = {};
    const unique: { username?: string; employeeCode?: string; nik?: string } = {};

    if (dto.username !== undefined) {
      unique.username = this.normalizeUsername(dto.username);
      data.username = unique.username;
    }
    if (dto.employeeCode !== undefined) {
      unique.employeeCode = this.normalizeEmployeeCode(dto.employeeCode);
      data.employeeCode = unique.employeeCode;
    }
    if (dto.nama !== undefined) data.nama = dto.nama.trim();
    if (dto.role !== undefined) data.role = dto.role;
    if (dto.jabatanId !== undefined) {
      if (dto.jabatanId === null) {
        data.jabatan = { disconnect: true };
      } else {
        await this.assertJabatanExists(dto.jabatanId);
        data.jabatan = { connect: { id: dto.jabatanId } };
      }
    }

    const profileData = this.buildProfileData(dto, existing.profile?.domisiliSamaKtp);
    if (dto.nik !== undefined) unique.nik = dto.nik;
    if (dto.nik !== undefined || Object.keys(profileData).length > 0) {
      const nik = dto.nik ?? existing.profile?.nik;
      if (!nik) throw new BadRequestException('NIK wajib diisi');
      this.assertTenure(
        dto.tanggalMasuk !== undefined ? dto.tanggalMasuk : existing.profile?.tanggalMasuk,
        dto.tanggalResign !== undefined ? dto.tanggalResign : existing.profile?.tanggalResign,
      );
      data.profile = {
        upsert: {
          create: { nik, ...profileData },
          update: { ...(dto.nik !== undefined ? { nik: dto.nik } : {}), ...profileData },
        },
      };
    }

    const changesPassword = dto.password !== undefined;
    const roleChanged = dto.role !== undefined && dto.role !== existing.role;
    if (changesPassword) {
      data.passwordHash = await argon2.hash(dto.password!, {
        type: argon2.argon2id,
      });
    }

    await this.assertUnique(unique, id);

    let user;
    try {
      user = await this.prisma.user.update({
        where: { id },
        data,
        select: userSelect,
      });
    } catch (error) {
      this.handleUnique(error);
      throw error;
    }

    // Password atau role baru membuat sesi lama tidak valid. Sesi aktor sendiri
    // dipertahankan agar admin yang mengganti passwordnya tidak langsung keluar.
    if ((changesPassword || roleChanged) && actor.id !== id) {
      await this.auth.revokeUserSessions(id);
    }

    return { data: present(user), passwordChanged: changesPassword };
  }

  async updateStatus(id: number, isActive: boolean, actor: Actor) {
    const existing = await this.findOne(id);
    this.assertCanManageTarget(actor, existing.role);

    if (actor.id === id && !isActive) {
      throw new BadRequestException('Anda tidak dapat menonaktifkan akun sendiri');
    }

    const user = await this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: userSelect,
    });

    if (!isActive) {
      await this.auth.revokeUserSessions(id);
    }

    return { data: present(user) };
  }

  async setPhoto(id: number, file: UploadedFileData | undefined, actor: Actor) {
    const user = await this.findOne(id);
    this.assertCanManageTarget(actor, user.role);

    if (!file) throw new BadRequestException('File foto wajib diunggah');
    if (file.size > MAX_PHOTO_BYTES) {
      throw new PayloadTooLargeException('Ukuran foto maksimal 2 MB');
    }
    const detected = detectFileType(file.buffer);
    if (!detected || detected.ext === 'pdf') {
      throw new BadRequestException('Foto harus berupa file JPG atau PNG');
    }

    const path = await saveUserPhoto(file.buffer, detected.ext);
    try {
      await this.replacePhoto(id, path);
    } catch (error) {
      await removeLeaveAttachment(path);
      throw error;
    }
    return { message: 'Foto berhasil diunggah', photoKey: basename(path) };
  }

  async removePhoto(id: number, actor: Actor) {
    const user = await this.findOne(id);
    this.assertCanManageTarget(actor, user.role);
    await this.replacePhoto(id, null);
    return { message: 'Foto dihapus' };
  }

  async getPhoto(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: { photoPath: true },
    });
    if (!user?.photoPath) throw new NotFoundException('Foto tidak ditemukan');

    let absolutePath: string;
    try {
      absolutePath = resolveAttachmentPath(user.photoPath);
      await access(absolutePath);
    } catch {
      throw new NotFoundException('File foto tidak ditemukan');
    }

    return {
      file: new StreamableFile(createReadStream(absolutePath)),
      mime: extname(user.photoPath) === '.png' ? 'image/png' : 'image/jpeg',
    };
  }

  private async replacePhoto(id: number, path: string | null) {
    const previous = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
      const user = await tx.user.findUnique({ where: { id }, select: { photoPath: true } });
      await tx.user.update({ where: { id }, data: { photoPath: path } });
      return user?.photoPath;
    });
    if (previous) await removeLeaveAttachment(previous);
  }

  async addDocument(
    id: number,
    dto: CreateUserDocumentDto,
    file: UploadedFileData | undefined,
    actor: Actor,
  ) {
    const user = await this.findOne(id);
    this.assertCanManageTarget(actor, user.role);

    if (!file) throw new BadRequestException('File dokumen wajib diunggah');
    if (file.size > MAX_ATTACHMENT_BYTES) {
      throw new PayloadTooLargeException('Ukuran dokumen maksimal 5 MB');
    }
    const detected = detectFileType(file.buffer);
    if (!detected) throw new BadRequestException('Dokumen harus berupa file JPG, PNG, atau PDF');
    if (user.documents.length >= MAX_DOCUMENTS_PER_USER) {
      throw new BadRequestException(`Dokumen maksimal ${MAX_DOCUMENTS_PER_USER} file per pegawai`);
    }

    const path = await saveUserDocument(file.buffer, detected.ext);
    const originalName = (file.originalname || `dokumen.${detected.ext}`)
      .replace(/[\r\n\\/]+/g, '_')
      .slice(0, 200);

    try {
      const document = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id} FOR UPDATE`;
        const count = await tx.userDocument.count({ where: { userId: id } });
        if (count >= MAX_DOCUMENTS_PER_USER) {
          throw new BadRequestException(`Dokumen maksimal ${MAX_DOCUMENTS_PER_USER} file per pegawai`);
        }
        return tx.userDocument.create({
          data: { userId: id, type: dto.type, originalName, path, mime: detected.mime, size: file.size },
          select: documentSelect,
        });
      });
      return { message: 'Dokumen berhasil diunggah', data: document };
    } catch (error) {
      await removeLeaveAttachment(path);
      throw error;
    }
  }

  async getDocument(id: number, documentId: number) {
    const document = await this.prisma.userDocument.findFirst({
      where: { id: documentId, userId: id },
      select: { path: true, originalName: true, mime: true },
    });
    if (!document) throw new NotFoundException('Dokumen tidak ditemukan');

    let absolutePath: string;
    try {
      absolutePath = resolveAttachmentPath(document.path);
      await access(absolutePath);
    } catch {
      throw new NotFoundException('File dokumen tidak ditemukan');
    }

    return {
      file: new StreamableFile(createReadStream(absolutePath)),
      mime: document.mime,
      name: document.originalName,
    };
  }

  async removeDocument(id: number, documentId: number, actor: Actor) {
    const user = await this.findOne(id);
    this.assertCanManageTarget(actor, user.role);

    const document = await this.prisma.userDocument.findFirst({
      where: { id: documentId, userId: id },
      select: { id: true, path: true },
    });
    if (!document) throw new NotFoundException('Dokumen tidak ditemukan');

    await this.prisma.userDocument.delete({ where: { id: document.id } });
    await removeLeaveAttachment(document.path);
    return { message: 'Dokumen dihapus' };
  }

  private buildProfileData(dto: ProfileFieldsDto, currentSamaKtp = false) {
    const data: Omit<Prisma.UserProfileCreateWithoutUserInput, 'nik'> = {};
    for (const field of textFields) {
      const value = dto[field];
      if (value !== undefined) data[field] = value?.trim() || null;
    }
    if (dto.domisiliSamaKtp !== undefined) data.domisiliSamaKtp = dto.domisiliSamaKtp;
    const samaKtp = dto.domisiliSamaKtp ?? currentSamaKtp;
    for (const field of domisiliFields) {
      const value = dto[field];
      // Bila sama dengan KTP, alamat tinggal tidak disimpan dobel agar tidak bisa berbeda.
      if (samaKtp) {
        if (dto.domisiliSamaKtp || value !== undefined) data[field] = null;
      } else if (value !== undefined) {
        data[field] = value?.trim() || null;
      }
    }
    if (dto.tanggalMasuk !== undefined) {
      data.tanggalMasuk = dto.tanggalMasuk ? parseDateOnly(dto.tanggalMasuk, 'Tanggal masuk') : null;
    }
    if (dto.tanggalResign !== undefined) {
      data.tanggalResign = dto.tanggalResign ? parseDateOnly(dto.tanggalResign, 'Tanggal resign') : null;
    }
    return data;
  }

  private assertTenure(masuk?: string | null, resign?: string | null) {
    if (resign && !masuk) throw new BadRequestException('Tanggal masuk wajib diisi bila ada tanggal resign');
    if (masuk && resign && resign < masuk) {
      throw new BadRequestException('Tanggal resign tidak boleh sebelum tanggal masuk');
    }
  }

  private normalizeUsername(value: string) {
    const username = value.trim().toLowerCase();
    if (!/^[a-z0-9._-]+$/.test(username)) {
      throw new BadRequestException('Username hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung');
    }
    return username;
  }

  private normalizeEmployeeCode(value: string) {
    const code = value.trim().toUpperCase();
    if (!/^[A-Z0-9._-]{2,30}$/.test(code)) {
      throw new BadRequestException('ID pegawai hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung (2-30 karakter)');
    }
    return code;
  }

  private async assertUnique(
    values: { username?: string; employeeCode?: string; nik?: string },
    exceptId?: number,
  ) {
    const notSelf = exceptId ? { NOT: { id: exceptId } } : {};

    if (values.username) {
      const found = await this.prisma.user.findFirst({
        where: { username: values.username, ...notSelf },
        select: { id: true },
      });
      if (found) throw new ConflictException('Username sudah digunakan');
    }

    if (values.employeeCode) {
      const found = await this.prisma.user.findFirst({
        where: { employeeCode: values.employeeCode, ...notSelf },
        select: { id: true },
      });
      if (found) throw new ConflictException('ID pegawai sudah digunakan');
    }

    if (values.nik) {
      const found = await this.prisma.userProfile.findFirst({
        where: { nik: values.nik, ...(exceptId ? { NOT: { userId: exceptId } } : {}) },
        select: { id: true },
      });
      if (found) throw new ConflictException('NIK sudah digunakan');
    }
  }

  private async assertJabatanExists(jabatanId: number) {
    const jabatan = await this.prisma.jabatan.findUnique({
      where: { id: jabatanId },
      select: { id: true },
    });
    if (!jabatan) throw new BadRequestException('Jabatan tidak ditemukan');
  }

  private handleUnique(error: unknown): void {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new ConflictException('Username, ID pegawai, atau NIK sudah digunakan');
    }
  }

  private assertCanManageTarget(actor: Actor, targetRole: Role) {
    if (targetRole === Role.SUPERVISOR && actor.role !== Role.SUPERVISOR) {
      throw new ForbiddenException('Hanya Supervisor yang dapat mengelola akun Supervisor');
    }
  }
}
