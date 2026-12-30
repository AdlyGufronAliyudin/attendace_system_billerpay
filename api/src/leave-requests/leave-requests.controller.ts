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
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import type { Role } from '../generated/prisma/enums.js';
import { CreateAdminLeaveDto } from './dto/create-admin-leave.dto.js';
import { CreateLeaveDto } from './dto/create-leave.dto.js';
import { QueryLeaveDto } from './dto/query-leave.dto.js';
import { ReviewLeaveDto } from './dto/review-leave.dto.js';
import { MAX_ATTACHMENT_BYTES } from './leave-storage.js';
import type { UploadedFileData } from './leave-storage.js';
import { LeaveRequestsService } from './leave-requests.service.js';

interface AuthenticatedRequest extends Request {
  user: { id: number; role: Role };
}

@Controller('leave-requests')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class LeaveRequestsController {
  constructor(private readonly leaves: LeaveRequestsService) {}

  @Post()
  @Roles('PEGAWAI')
  @UseInterceptors(
    FileInterceptor('attachment', { limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1 } }),
  )
  create(
    @Body() dto: CreateLeaveDto,
    @UploadedFile() file: UploadedFileData | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leaves.create(dto, file, request.user);
  }

  /** Izin dicatat langsung oleh admin/supervisor: otomatis disetujui, tanpa lampiran. */
  @Post('admin')
  createByAdmin(@Body() dto: CreateAdminLeaveDto, @Req() request: AuthenticatedRequest) {
    return this.leaves.createByAdmin(dto, request.user);
  }

  @Delete(':id')
  removeByAdmin(@Param('id', ParseIntPipe) id: number) {
    return this.leaves.removeByAdmin(id);
  }

  @Get('me')
  @Roles('PEGAWAI')
  findMine(@Query() query: QueryLeaveDto, @Req() request: AuthenticatedRequest) {
    return this.leaves.findMine(query, request.user);
  }

  @Get()
  findAll(@Query() query: QueryLeaveDto) {
    return this.leaves.findAll(query);
  }

  @Get(':id')
  @Roles('SUPERVISOR', 'ADMIN', 'PEGAWAI')
  findOne(@Param('id', ParseIntPipe) id: number, @Req() request: AuthenticatedRequest) {
    return this.leaves.findOne(id, request.user);
  }

  @Get(':id/attachment')
  @Roles('SUPERVISOR', 'ADMIN', 'PEGAWAI')
  async attachment(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { file, mime, name } = await this.leaves.getAttachment(id, request.user);
    response.setHeader('Content-Type', mime);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader(
      'Content-Disposition',
      `inline; filename*=UTF-8''${encodeURIComponent(name)}`,
    );
    return file;
  }

  @Patch(':id/review')
  review(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewLeaveDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.leaves.review(id, dto, request.user);
  }
}
