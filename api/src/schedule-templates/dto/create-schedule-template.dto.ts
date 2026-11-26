import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { TemplateDateDto, TemplateDayDto, TemplateGroupDto } from './template-day.dto.js';

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TEMPLATE_PATTERNS = ['WEEKLY', 'MONTHLY', 'YEARLY'] as const;
export type TemplatePatternValue = (typeof TEMPLATE_PATTERNS)[number];
export const TEMPLATE_MODES = ['REGULAR', 'GROUP_ROTATION'] as const;
export type TemplateModeValue = (typeof TEMPLATE_MODES)[number];
export const MAX_TEMPLATE_GROUPS = 10;

export class CreateScheduleTemplateDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId!: number;

  @IsIn(TEMPLATE_PATTERNS)
  pattern!: TemplatePatternValue;

  @IsOptional()
  @IsIn(TEMPLATE_MODES)
  mode?: TemplateModeValue;

  @Matches(DATE_PATTERN, { message: 'startDate harus berformat YYYY-MM-DD' })
  startDate!: string;

  @Matches(DATE_PATTERN, { message: 'endDate harus berformat YYYY-MM-DD' })
  endDate!: string;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(7)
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

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(MAX_TEMPLATE_GROUPS)
  @ValidateNested({ each: true })
  @Type(() => TemplateGroupDto)
  groups?: TemplateGroupDto[];
}
