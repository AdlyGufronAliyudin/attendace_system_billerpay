import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { QueryShiftDto } from './dto/query-shift.dto.js';
import { ShiftsService } from './shifts.service.js';

@Controller('shifts')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class ShiftsController {
  constructor(private readonly shifts: ShiftsService) {}

  @Get()
  findAll(@Query() query: QueryShiftDto) {
    return this.shifts.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.shifts.findOne(id);
  }
}
