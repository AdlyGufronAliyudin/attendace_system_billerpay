import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { DATE_ONLY_PATTERN } from '../../common/date-only.js';

export const PENDIDIKAN_OPTIONS = ['SD', 'SMP', 'SMA/SMK', 'D3', 'S1/D4', 'S2', 'S3'] as const;

// Kode provinsi (2), kabupaten (4), kecamatan (7), atau desa (10 digit).
const WILAYAH_CODE_PATTERN = /^(\d{2}|\d{4}|\d{7}|\d{10})$/;

export class ProfileFieldsDto {
  @IsOptional()
  @Matches(/^\+?\d{8,15}$/, { message: 'No HP harus berupa 8-15 digit angka' })
  noHp?: string | null;

  @IsOptional()
  @IsIn(PENDIDIKAN_OPTIONS)
  pendidikan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  alamat?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  provinsi?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  kabupaten?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  kecamatan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  desa?: string | null;

  @IsOptional()
  @Matches(WILAYAH_CODE_PATTERN, { message: 'Kode wilayah tidak valid' })
  wilayahKode?: string | null;

  @IsOptional()
  @Matches(/^\d{1,3}$/, { message: 'RT harus berupa angka (maks. 3 digit)' })
  rt?: string | null;

  @IsOptional()
  @Matches(/^\d{1,3}$/, { message: 'RW harus berupa angka (maks. 3 digit)' })
  rw?: string | null;

  @IsOptional()
  @IsBoolean()
  domisiliSamaKtp?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  domisiliAlamat?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  domisiliProvinsi?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  domisiliKabupaten?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  domisiliKecamatan?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  domisiliDesa?: string | null;

  @IsOptional()
  @Matches(WILAYAH_CODE_PATTERN, { message: 'Kode wilayah tempat tinggal tidak valid' })
  domisiliWilayahKode?: string | null;

  @IsOptional()
  @Matches(/^\d{1,3}$/, { message: 'RT tempat tinggal harus berupa angka (maks. 3 digit)' })
  domisiliRt?: string | null;

  @IsOptional()
  @Matches(/^\d{1,3}$/, { message: 'RW tempat tinggal harus berupa angka (maks. 3 digit)' })
  domisiliRw?: string | null;

  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'Tanggal masuk harus berformat YYYY-MM-DD' })
  tanggalMasuk?: string | null;

  @IsOptional()
  @Matches(DATE_ONLY_PATTERN, { message: 'Tanggal resign harus berformat YYYY-MM-DD' })
  tanggalResign?: string | null;
}
