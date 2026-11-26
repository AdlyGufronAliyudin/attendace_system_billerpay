import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Redis } from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor() {
    const redisUrl = process.env.REDIS_URL;

    if (!redisUrl) {
      throw new Error('REDIS_URL environment variable is not configured');
    }

    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      connectTimeout: 10000,
      maxRetriesPerRequest: 1,
      retryStrategy(times) {
        return Math.min(times * 1000, 5000);
      },
    });

    this.client.on('connect', () => {
      this.logger.log('Redis connection established');
    });

    this.client.on('ready', () => {
      this.logger.log('Redis is ready');
    });

    this.client.on('error', (error: Error) => {
      this.logger.error(`Redis connection error: ${error.message}`);
    });

    this.client.on('close', () => {
      this.logger.warn('Redis connection closed');
    });

    this.client.on('reconnecting', () => {
      this.logger.warn('Reconnecting to Redis...');
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.client.connect();
      await this.client.ping();

      this.logger.log('Redis connection verified successfully');
    } catch (error) {
      this.logger.error('Failed to initialize Redis connection');

      this.client.disconnect();

      throw error;
    }
  }

  getClient(): Redis {
    return this.client;
  }

  async ping(): Promise<string> {
    try {
      return await this.client.ping();
    } catch {
      throw new ServiceUnavailableException(
        'Redis service is currently unavailable',
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.status === 'ready') {
      await this.client.quit();
    } else {
      this.client.disconnect();
    }

    this.logger.log('Redis connection closed');
  }
}
