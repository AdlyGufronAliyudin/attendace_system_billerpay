import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { ShiftPresetsController } from './shift-presets.controller.js';
import { ShiftPresetsService } from './shift-presets.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [ShiftPresetsController],
  providers: [ShiftPresetsService, RolesGuard],
})
export class ShiftPresetsModule {}
