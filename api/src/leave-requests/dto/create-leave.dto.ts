import { IsEnum, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';
import { LeaveType } from '../../generated/prisma/enums.js';

export class CreateLeaveDto {
  @IsEnum(LeaveType)
  type!: LeaveType;

  @Matches(DATE_ONLY_PATTERN, { message: 'startDate harus berformat YYYY-MM-DD' })
  startDate!: string;

  @Matches(DATE_ONLY_PATTERN, { message: 'endDate harus berformat YYYY-MM-DD' })
  endDate!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(1000)
  reason!: string;
}
