import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ShiftsModule } from '../shifts/shifts.module.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { SchedulesController } from './schedules.controller.js';
import { SchedulesService } from './schedules.service.js';

@Module({
  imports: [PrismaModule, AuthModule, ShiftsModule],
  controllers: [SchedulesController],
  providers: [SchedulesService, RolesGuard],
})
export class SchedulesModule {}
