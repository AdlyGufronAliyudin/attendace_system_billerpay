import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';

export class QueryScheduleDto {
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate harus berformat YYYY-MM-DD' })
  startDate!: string;

  @Matches(DATE_ONLY_PATTERN, { message: 'endDate harus berformat YYYY-MM-DD' })
  endDate!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
