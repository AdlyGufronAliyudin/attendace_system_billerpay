import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { SaveShiftPresetDto } from './dto/save-shift-preset.dto.js';

export const MAX_PRESETS = 30;

const presetSelect = {
  id: true,
  name: true,
  startTime: true,
  endTime: true,
  color: true,
  lateToleranceMinutes: true,
} as const;

@Injectable()
export class ShiftPresetsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const data = await this.prisma.shiftPreset.findMany({
      select: presetSelect,
      orderBy: [{ startTime: 'asc' }, { id: 'asc' }],
    });
    return { data };
  }

  async create(dto: SaveShiftPresetDto) {
    if ((await this.prisma.shiftPreset.count()) >= MAX_PRESETS) {
      throw new BadRequestException(`Maksimal ${MAX_PRESETS} preset shift`);
    }
    const data = await this.prisma.shiftPreset.create({
      data: await this.normalize(dto),
      select: presetSelect,
    });
    return { message: 'Preset shift ditambahkan', data };
  }

  async update(id: number, dto: SaveShiftPresetDto) {
    await this.assertExists(id);
    const data = await this.prisma.shiftPreset.update({
      where: { id },
      data: await this.normalize(dto, id),
      select: presetSelect,
    });
    return { message: 'Preset shift diperbarui', data };
  }

  async remove(id: number) {
    await this.assertExists(id);
    await this.prisma.shiftPreset.delete({ where: { id } });
    return { message: 'Preset shift dihapus' };
  }

  private async assertExists(id: number) {
    const found = await this.prisma.shiftPreset.findUnique({ where: { id }, select: { id: true } });
    if (!found) throw new NotFoundException('Preset shift tidak ditemukan');
  }

  private async normalize(dto: SaveShiftPresetDto, ignoreId?: number) {
    const name = dto.name.trim();
    if (name.length < 2) throw new BadRequestException('Nama preset minimal 2 karakter');
    if (dto.startTime === dto.endTime) {
      throw new BadRequestException('Jam mulai dan jam selesai tidak boleh sama');
    }
    const duplicate = await this.prisma.shiftPreset.findFirst({
      where: {
        name: { equals: name, mode: 'insensitive' },
        ...(ignoreId ? { id: { not: ignoreId } } : {}),
      },
      select: { id: true },
    });
    if (duplicate) throw new ConflictException(`Preset "${name}" sudah ada`);
    return {
      name,
      startTime: dto.startTime,
      endTime: dto.endTime,
      color: dto.color.toUpperCase(),
      lateToleranceMinutes: dto.lateToleranceMinutes,
    };
  }
}
