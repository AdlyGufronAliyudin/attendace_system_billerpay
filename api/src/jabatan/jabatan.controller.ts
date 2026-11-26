import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { CreateJabatanDto } from './dto/create-jabatan.dto.js';
import { QueryJabatanDto } from './dto/query-jabatan.dto.js';
import { UpdateJabatanDto } from './dto/update-jabatan.dto.js';
import { JabatanService } from './jabatan.service.js';

@Controller('jabatan')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class JabatanController {
  constructor(private readonly jabatan: JabatanService) {}

  @Get()
  findAll(@Query() query: QueryJabatanDto) {
    return this.jabatan.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return { data: await this.jabatan.findOne(id) };
  }

  @Post()
  create(@Body() dto: CreateJabatanDto) {
    return this.jabatan.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateJabatanDto,
  ) {
    return this.jabatan.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.jabatan.remove(id);
  }
}
