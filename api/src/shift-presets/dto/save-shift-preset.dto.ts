import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { TIME_PATTERN } from '../../common/date-only.js';

export class SaveShiftPresetDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @Matches(TIME_PATTERN, { message: 'startTime harus berformat HH:mm' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'endTime harus berformat HH:mm' })
  endTime!: string;

  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'color harus berformat #RRGGBB' })
  color!: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(240)
  lateToleranceMinutes!: number;
}
