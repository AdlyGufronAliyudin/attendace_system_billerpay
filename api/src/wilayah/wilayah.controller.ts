import {
  Controller,
  Get,
  Param,
  BadRequestException,
} from '@nestjs/common';
import { WilayahService } from './wilayah.service.js';

@Controller('wilayah')
export class WilayahController {
  constructor(private readonly wilayahService: WilayahService) {}

  @Get('provinces')
  getProvinces() {
    return this.wilayahService.getProvinces();
  }

  @Get('regencies/:provinceCode')
  getRegencies(@Param('provinceCode') provinceCode: string) {
    this.validateCode(provinceCode, 2, 'provinsi');
    return this.wilayahService.getRegencies(provinceCode);
  }

  @Get('districts/:regencyCode')
  getDistricts(@Param('regencyCode') regencyCode: string) {
    this.validateCode(regencyCode, 4, 'kabupaten/kota');
    return this.wilayahService.getDistricts(regencyCode);
  }

  @Get('villages/:districtCode')
  getVillages(@Param('districtCode') districtCode: string) {
    this.validateCode(districtCode, 7, 'kecamatan');
    return this.wilayahService.getVillages(districtCode);
  }

  private validateCode(
    code: string,
    expectedLength: number,
    label: string,
  ): void {
    if (!new RegExp(`^\\d{${expectedLength}}$`).test(code)) {
      throw new BadRequestException(
        `Kode ${label} harus terdiri dari ${expectedLength} digit`,
      );
    }
  }
}
