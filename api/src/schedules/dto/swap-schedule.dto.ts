import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';

export class SwapScheduleDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userAId!: number;

  @Matches(DATE_ONLY_PATTERN, { message: 'dateA harus berformat YYYY-MM-DD' })
  dateA!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  userBId!: number;

  @Matches(DATE_ONLY_PATTERN, { message: 'dateB harus berformat YYYY-MM-DD' })
  dateB!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
