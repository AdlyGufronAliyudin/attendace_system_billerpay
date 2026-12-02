import * as dotenv from 'dotenv';
dotenv.config();

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy) {
    const adapter = app.getHttpAdapter().getInstance() as {
      set?: (setting: string, val: unknown) => void;
    };
    const parsedProxy =
      trustProxy === 'true'
        ? true
        : /^\d+$/.test(trustProxy)
          ? Number(trustProxy)
          : trustProxy;
    adapter.set?.('trust proxy', parsedProxy);
  }

  const allowedOrigins = (process.env.ADMIN_ORIGIN ?? 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: allowedOrigins.length <= 1 ? (allowedOrigins[0] ?? 'http://localhost:3000') : allowedOrigins,
    credentials: false,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  await app.listen(process.env.PORT ?? 4000);
}

await bootstrap();
