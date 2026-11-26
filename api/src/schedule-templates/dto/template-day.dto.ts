import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { ShiftInputDto } from './shift-input.dto.js';

export class TemplateDayDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(7)
  weekday!: number;

  @IsBoolean()
  isDayOff!: boolean;

  @IsArray()
  @ArrayMaxSize(1, { message: "Satu hari hanya boleh memiliki satu shift" })
  @ValidateNested({ each: true })
  @Type(() => ShiftInputDto)
  shifts!: ShiftInputDto[];
}

export class TemplateDateDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date harus berformat YYYY-MM-DD' })
  date!: string;

  @IsArray()
  @ArrayMaxSize(1, { message: "Satu hari hanya boleh memiliki satu shift" })
  @ValidateNested({ each: true })
  @Type(() => ShiftInputDto)
  shifts!: ShiftInputDto[];
}

export class TemplateGroupDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  name!: string;

  @IsArray()
  @ArrayMaxSize(500)
  @ArrayUnique()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  userIds!: number[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(7)
  @ValidateNested({ each: true })
  @Type(() => TemplateDayDto)
  days?: TemplateDayDto[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1100)
  @ValidateNested({ each: true })
  @Type(() => TemplateDateDto)
  dates?: TemplateDateDto[];
}
