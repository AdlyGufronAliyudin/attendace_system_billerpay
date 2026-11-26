import { Type } from 'class-transformer';
import { IsInt, Matches, Min } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';

export class RemoveAssignmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  userId!: number;

  @Matches(DATE_ONLY_PATTERN, { message: 'date harus berformat YYYY-MM-DD' })
  date!: string;
}
