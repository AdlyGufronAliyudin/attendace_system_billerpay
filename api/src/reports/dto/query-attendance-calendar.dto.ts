import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Min } from 'class-validator';

export class QueryAttendanceCalendarDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'month harus berformat YYYY-MM' })
  month!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId?: number;
}
