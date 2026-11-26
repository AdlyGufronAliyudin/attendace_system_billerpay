import { IsIn } from 'class-validator';

export const DOCUMENT_TYPES = ['CV', 'KK', 'KTP', 'IJAZAH', 'LAINNYA'] as const;

export class CreateUserDocumentDto {
  @IsIn(DOCUMENT_TYPES)
  type!: (typeof DOCUMENT_TYPES)[number];
}
