import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { OvertimeController } from './overtime.controller.js';
import { OvertimeService } from './overtime.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [OvertimeController],
  providers: [OvertimeService, RolesGuard],
})
export class OvertimeModule {}
