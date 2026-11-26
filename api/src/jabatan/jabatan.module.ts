import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { JabatanController } from './jabatan.controller.js';
import { JabatanService } from './jabatan.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [JabatanController],
  providers: [JabatanService, RolesGuard],
})
export class JabatanModule {}
