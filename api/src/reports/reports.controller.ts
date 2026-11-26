import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Roles } from '../users/decorators/roles.decorator.js';
import { RolesGuard } from '../users/guards/roles.guard.js';
import { QueryAttendanceCalendarDto } from './dto/query-attendance-calendar.dto.js';
import { QueryAttendanceReportDto } from './dto/query-attendance-report.dto.js';
import { QueryAuditLogDto } from './dto/query-audit-log.dto.js';
import { QueryLeaderboardDto } from './dto/query-leaderboard.dto.js';
import { ReportRangeDto } from './dto/report-range.dto.js';
import { ReportsService } from './reports.service.js';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SUPERVISOR', 'ADMIN')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('summary')
  summary(@Query() query: ReportRangeDto) {
    return this.reports.summary(query);
  }

  @Get('attendance')
  attendance(@Query() query: QueryAttendanceReportDto) {
    return this.reports.attendance(query);
  }

  @Get('leaderboard')
  leaderboard(@Query() query: QueryLeaderboardDto) {
    return this.reports.leaderboard(query);
  }

  @Get('calendar')
  calendar(@Query() query: QueryAttendanceCalendarDto) {
    return this.reports.calendar(query);
  }

  @Get('audit-logs')
  auditLogs(@Query() query: QueryAuditLogDto) {
    return this.reports.auditLogs(query);
  }
}
