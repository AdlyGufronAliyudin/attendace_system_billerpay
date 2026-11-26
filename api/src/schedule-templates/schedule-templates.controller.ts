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
import { CreateScheduleTemplateDto } from './dto/create-schedule-template.dto.js';
import { QueryScheduleTemplateDto } from './dto/query-schedule-template.dto.js';
import { UpdateScheduleTemplateDto } from './dto/update-schedule-template.dto.js';
import { UpdateTemplateStatusDto } from './dto/update-template-status.dto.js';
import { ScheduleTemplatesService } from './schedule-templates.service.js';

@Controller('schedule-templates')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class ScheduleTemplatesController {
  constructor(private readonly templates: ScheduleTemplatesService) {}

  @Get()
  findAll(@Query() query: QueryScheduleTemplateDto) {
    return this.templates.findAll(query);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number) {
    return { data: await this.templates.findOne(id) };
  }

  @Post()
  create(@Body() dto: CreateScheduleTemplateDto) {
    return this.templates.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateScheduleTemplateDto,
  ) {
    return this.templates.update(id, dto);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateTemplateStatusDto,
  ) {
    return this.templates.updateStatus(id, dto.isActive);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.templates.remove(id);
  }
}
