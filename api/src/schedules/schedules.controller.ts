import {
  Body,
  Controller,
  Delete,
  Get,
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
import { AssignScheduleDto } from './dto/assign-schedule.dto.js';
import { BulkAssignScheduleDto } from './dto/bulk-assign-schedule.dto.js';
import { QueryAssignmentDto } from './dto/query-assignment.dto.js';
import { QueryScheduleDto } from './dto/query-schedule.dto.js';
import { QuerySwapDto } from './dto/query-swap.dto.js';
import { RemoveAssignmentDto } from './dto/remove-assignment.dto.js';
import { SwapScheduleDto } from './dto/swap-schedule.dto.js';
import { SchedulesService } from './schedules.service.js';

interface AuthenticatedRequest extends Request {
  user: { id: number; role: Role };
}

@Controller('schedules')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class SchedulesController {
  constructor(private readonly schedules: SchedulesService) {}

  @Get()
  findAll(@Query() query: QueryScheduleDto) {
    return this.schedules.findAll(query);
  }

  @Get('assignments')
  listAssignments(@Query() query: QueryAssignmentDto) {
    return this.schedules.listAssignments(query);
  }

  @Post('assignments')
  assign(@Body() dto: AssignScheduleDto, @Req() request: AuthenticatedRequest) {
    return this.schedules.assign(dto, request.user);
  }

  @Post('assignments/bulk')
  assignBulk(@Body() dto: BulkAssignScheduleDto, @Req() request: AuthenticatedRequest) {
    return this.schedules.assignBulk(dto, request.user);
  }

  @Delete('assignments')
  removeAssignment(@Query() query: RemoveAssignmentDto) {
    return this.schedules.removeAssignment(query);
  }

  @Get('swaps')
  listSwaps(@Query() query: QuerySwapDto) {
    return this.schedules.listSwaps(query);
  }

  @Post('swaps')
  swap(@Body() dto: SwapScheduleDto, @Req() request: AuthenticatedRequest) {
    return this.schedules.swap(dto, request.user);
  }
}
