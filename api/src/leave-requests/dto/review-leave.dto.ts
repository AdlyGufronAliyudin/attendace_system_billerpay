import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';

export class ReviewLeaveDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
