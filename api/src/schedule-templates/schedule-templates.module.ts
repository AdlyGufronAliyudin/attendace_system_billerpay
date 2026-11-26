import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { ShiftsModule } from '../shifts/shifts.module.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { ScheduleTemplatesController } from './schedule-templates.controller.js';
import { ScheduleTemplatesService } from './schedule-templates.service.js';

@Module({
  imports: [PrismaModule, AuthModule, ShiftsModule],
  controllers: [ScheduleTemplatesController],
  providers: [ScheduleTemplatesService, RolesGuard],
})
export class ScheduleTemplatesModule {}
