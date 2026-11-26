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
import {
  DATE_PATTERN,
  MAX_TEMPLATE_GROUPS,
  TEMPLATE_MODES,
  TEMPLATE_PATTERNS,
} from '../../schedule-templates/dto/create-schedule-template.dto.js';
import type { TemplateModeValue, TemplatePatternValue } from '../../schedule-templates/dto/create-schedule-template.dto.js';
import { TemplateDateDto, TemplateDayDto, TemplateGroupDto } from '../../schedule-templates/dto/template-day.dto.js';

export class UpdateScheduleTemplateDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId?: number;

  @IsOptional()
  @IsIn(TEMPLATE_PATTERNS)
  pattern?: TemplatePatternValue;

  @IsOptional()
  @IsIn(TEMPLATE_MODES)
  mode?: TemplateModeValue;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'startDate harus berformat YYYY-MM-DD' })
  startDate?: string;

  @IsOptional()
  @Matches(DATE_PATTERN, { message: 'endDate harus berformat YYYY-MM-DD' })
  endDate?: string;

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
