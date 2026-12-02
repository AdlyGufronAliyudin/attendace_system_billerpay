import { Test, TestingModule } from '@nestjs/testing';
import { RedisService } from './redis.service.js';

describe('RedisService', () => {
  let service: RedisService;
  const previousRedisUrl = process.env.REDIS_URL;

  beforeEach(async () => {
    process.env.REDIS_URL ??= 'redis://127.0.0.1:6379';
    const module: TestingModule = await Test.createTestingModule({
      providers: [RedisService],
    }).compile();

    service = module.get<RedisService>(RedisService);
  });

  afterEach(() => {
    if (previousRedisUrl === undefined) {
      delete process.env.REDIS_URL;
    } else {
      process.env.REDIS_URL = previousRedisUrl;
    }
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
