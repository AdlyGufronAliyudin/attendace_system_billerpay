import { Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Min } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';

export class ReportRangeDto {
  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'startDate harus berformat YYYY-MM-DD' })
  startDate?: string;

  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'endDate harus berformat YYYY-MM-DD' })
  endDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId?: number;
}
