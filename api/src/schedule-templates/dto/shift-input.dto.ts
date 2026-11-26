import { Type } from 'class-transformer';
import { IsInt, IsString, Matches, Max, MaxLength, Min, MinLength, IsOptional } from 'class-validator';

export const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

export class ShiftInputDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @Matches(TIME_PATTERN, { message: 'Jam mulai harus menggunakan format HH:mm' })
  startTime!: string;

  @Matches(TIME_PATTERN, { message: 'Jam selesai harus menggunakan format HH:mm' })
  endTime!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(240)
  lateToleranceMinutes?: number;

  @IsOptional()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Warna harus berformat #RRGGBB' })
  color?: string;
}
