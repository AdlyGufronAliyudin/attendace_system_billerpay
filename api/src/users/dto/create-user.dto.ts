import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  Min,
} from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';
import { ProfileFieldsDto } from './profile-fields.dto.js';

export class CreateUserDto extends ProfileFieldsDto {
  @Matches(/^\d{16}$/, { message: 'NIK harus 16 digit angka' })
  nik!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(30)
  @Matches(/^[a-zA-Z0-9._-]+$/, {
    message: 'ID pegawai hanya boleh berisi huruf, angka, titik, garis bawah, dan tanda hubung',
  })
  employeeCode!: string;

  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  nama!: string;

  @IsEnum(Role)
  role!: Role;

  @IsOptional()
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  jabatanId?: number | null;
}
