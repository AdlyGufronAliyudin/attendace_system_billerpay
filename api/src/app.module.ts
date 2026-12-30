import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { AuthModule } from './auth/auth.module.js';
import { UsersModule } from './users/users.module.js';
import { JabatanModule } from './jabatan/jabatan.module.js';
import { SchedulesModule } from './schedules/schedules.module.js';
import { OvertimeModule } from './overtime/overtime.module.js';
import { LeaveRequestsModule } from './leave-requests/leave-requests.module.js';
import { ShiftsModule } from './shifts/shifts.module.js';
import { ScheduleTemplatesModule } from './schedule-templates/schedule-templates.module.js';
import { ShiftPresetsModule } from './shift-presets/shift-presets.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { AuditModule } from './audit/audit.module.js';
import { WilayahModule } from './wilayah/wilayah.module.js';

@Module({
  imports: [PrismaModule, RedisModule, AuthModule, UsersModule, JabatanModule, ShiftsModule, ScheduleTemplatesModule, SchedulesModule, OvertimeModule, LeaveRequestsModule, ReportsModule, AuditModule, WilayahModule, ShiftPresetsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
