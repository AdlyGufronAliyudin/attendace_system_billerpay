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
import { MAX_ATTACHMENT_BYTES } from '../leave-requests/leave-storage.js';
import type { UploadedFileData } from '../leave-requests/leave-storage.js';
import { CreateUserDocumentDto } from './dto/create-user-document.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from './decorators/roles.decorator.js';
import { RolesGuard } from './guards/roles.guard.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { QueryUserDto } from './dto/query-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { UsersService } from './users.service.js';
import type { Role } from '../generated/prisma/enums.js';

interface AuthenticatedRequest extends Request {
  user: { id: number; role: Role };
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  findAll(@Query() query: QueryUserDto) {
    return this.users.findAll(query);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.users.findOne(id);
  }

  @Post()
  create(
    @Body() dto: CreateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.create(dto, request.user);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.update(id, dto, request.user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.updateStatus(id, dto.isActive, request.user);
  }

  @Post(':id/photo')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: 2 * 1024 * 1024, files: 1 } }),
  )
  setPhoto(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: UploadedFileData | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.setPhoto(id, file, request.user);
  }

  @Get(':id/photo')
  async getPhoto(
    @Param('id', ParseIntPipe) id: number,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { file, mime } = await this.users.getPhoto(id);
    response.setHeader('Content-Type', mime);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'private, no-store');
    return file;
  }

  @Delete(':id/photo')
  removePhoto(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.removePhoto(id, request.user);
  }

  @Post(':id/documents')
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: MAX_ATTACHMENT_BYTES, files: 1 } }),
  )
  addDocument(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateUserDocumentDto,
    @UploadedFile() file: UploadedFileData | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.addDocument(id, dto, file, request.user);
  }

  @Get(':id/documents/:documentId/file')
  async getDocument(
    @Param('id', ParseIntPipe) id: number,
    @Param('documentId', ParseIntPipe) documentId: number,
    @Res({ passthrough: true }) response: Response,
  ) {
    const { file, mime, name } = await this.users.getDocument(id, documentId);
    response.setHeader('Content-Type', mime);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'private, no-store');
    response.setHeader('Content-Disposition', `inline; filename*=UTF-8''${encodeURIComponent(name)}`);
    return file;
  }

  @Delete(':id/documents/:documentId')
  removeDocument(
    @Param('id', ParseIntPipe) id: number,
    @Param('documentId', ParseIntPipe) documentId: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.users.removeDocument(id, documentId, request.user);
  }
}
