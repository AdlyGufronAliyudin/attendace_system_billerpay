import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';
import { ShiftInputDto } from '../../schedule-templates/dto/shift-input.dto.js';

export class BulkAssignSlotDto {
  @Matches(DATE_ONLY_PATTERN, { message: 'date harus berformat YYYY-MM-DD' })
  date!: string;

  @IsBoolean()
  isDayOff!: boolean;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  shiftIds?: number[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1, { message: 'Satu hari hanya boleh memiliki satu shift' })
  @ValidateNested({ each: true })
  @Type(() => ShiftInputDto)
  shifts?: ShiftInputDto[];

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class BulkAssignScheduleDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(366)
  @ValidateNested({ each: true })
  @Type(() => BulkAssignSlotDto)
  slots!: BulkAssignSlotDto[];
}
