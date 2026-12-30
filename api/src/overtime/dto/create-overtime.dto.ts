import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { DATE_ONLY_PATTERN, TIME_PATTERN } from '../../common/date-only.js';

export class OvertimeSlotDto {
  @Matches(DATE_ONLY_PATTERN, { message: 'date harus berformat YYYY-MM-DD' })
  date!: string;

  @Matches(TIME_PATTERN, { message: 'startTime harus berformat HH:mm' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'endTime harus berformat HH:mm' })
  endTime!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class CreateOvertimeDto extends OvertimeSlotDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;
}
