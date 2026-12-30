import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { SaveShiftPresetDto } from './dto/save-shift-preset.dto.js';
import { ShiftPresetsService } from './shift-presets.service.js';

@Controller('shift-presets')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class ShiftPresetsController {
  constructor(private readonly presets: ShiftPresetsService) {}

  @Get()
  findAll() {
    return this.presets.findAll();
  }

  @Post()
  create(@Body() dto: SaveShiftPresetDto) {
    return this.presets.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: SaveShiftPresetDto) {
    return this.presets.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.presets.remove(id);
  }
}
