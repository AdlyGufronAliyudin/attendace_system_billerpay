import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import type { Role } from '../generated/prisma/enums.js';
import { CreateBulkOvertimeDto } from './dto/create-bulk-overtime.dto.js';
import { CreateOvertimeDto } from './dto/create-overtime.dto.js';
import { QueryOvertimeDto } from './dto/query-overtime.dto.js';
import { OvertimeService } from './overtime.service.js';

interface AuthenticatedRequest extends Request {
  user: { id: number; role: Role };
}

@Controller('overtime')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class OvertimeController {
  constructor(private readonly overtime: OvertimeService) {}

  @Get()
  findAll(@Query() query: QueryOvertimeDto) {
    return this.overtime.findAll(query);
  }

  @Post()
  create(@Body() dto: CreateOvertimeDto, @Req() request: AuthenticatedRequest) {
    return this.overtime.create(dto, request.user.id);
  }

  @Post('bulk')
  createBulk(@Body() dto: CreateBulkOvertimeDto, @Req() request: AuthenticatedRequest) {
    return this.overtime.createBulk(dto, request.user.id);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.overtime.cancel(id);
  }
}
