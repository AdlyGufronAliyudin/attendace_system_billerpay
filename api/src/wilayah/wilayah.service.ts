import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';

type WilayahItem = {
  id: string;
  name: string;
};

type CacheEntry = {
  expiresAt: number;
  data: WilayahItem[];
};

@Injectable()
export class WilayahService {
  private readonly logger = new Logger(WilayahService.name);
  private readonly baseUrl =
    'https://emsifa.github.io/api-wilayah-indonesia/api';
  private readonly cacheTtlMs = 24 * 60 * 60 * 1000;
  private readonly cache = new Map<string, CacheEntry>();
  private readonly pending = new Map<string, Promise<WilayahItem[]>>();

  async getProvinces(): Promise<WilayahItem[]> {
    return this.fetchList('provinces');
  }

  async getRegencies(provinceCode: string): Promise<WilayahItem[]> {
    return this.fetchList(`regencies/${provinceCode}`, provinceCode);
  }

  async getDistricts(regencyCode: string): Promise<WilayahItem[]> {
    return this.fetchList(`districts/${regencyCode}`, regencyCode);
  }

  async getVillages(districtCode: string): Promise<WilayahItem[]> {
    return this.fetchList(`villages/${districtCode}`, districtCode);
  }

  private async fetchList(
    path: string,
    code?: string,
  ): Promise<WilayahItem[]> {
    if (code !== undefined && !/^\d+$/.test(code)) {
      // This is a defensive check; controller validation should reject it first.
      throw new BadGatewayException('Kode wilayah tidak valid');
    }

    const cached = this.cache.get(path);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    const existingRequest = this.pending.get(path);
    if (existingRequest) {
      return existingRequest;
    }

    const request = this.requestList(path);
    this.pending.set(path, request);

    try {
      const data = await request;
      this.cache.set(path, {
        data,
        expiresAt: Date.now() + this.cacheTtlMs,
      });
      return data;
    } finally {
      this.pending.delete(path);
    }
  }

  private async requestList(path: string): Promise<WilayahItem[]> {
    try {
      const response = await fetch(`${this.baseUrl}/${path}.json`, {
        signal: AbortSignal.timeout(15_000),
        headers: { Accept: 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Wilayah source returned HTTP ${response.status}`);
      }

      const payload: unknown = await response.json();
      if (!Array.isArray(payload)) {
        throw new Error('Format response wilayah tidak sesuai');
      }

      return payload.map((item: unknown) => {
        if (
          typeof item !== 'object' ||
          item === null ||
          !('id' in item) ||
          !('name' in item) ||
          typeof item.id !== 'string' ||
          typeof item.name !== 'string'
        ) {
          throw new Error('Item response wilayah tidak valid');
        }

        return { id: item.id, name: item.name };
      });
    } catch (error) {
      this.logger.error(
        `Gagal mengambil data wilayah untuk "${path}"`,
        error instanceof Error ? error.stack : String(error),
      );
      throw new BadGatewayException(
        'Gagal mengambil data wilayah dari penyedia data',
      );
    }
  }
}
