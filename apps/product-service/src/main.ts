import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { assertProductionSecrets } from '@ecommerce/shared';
import { static as expressStatic } from 'express';
import { mkdir } from 'node:fs/promises';
import { AppModule, ObserveInstrument } from './app.module.js';
import { uploadDirectory } from './media/media.constants.js';

async function bootstrap() {
  assertProductionSecrets(process.env);
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  const uploads = uploadDirectory();
  await mkdir(uploads, { recursive: true });
  app.use(
    '/uploads',
    expressStatic(uploads, {
      immutable: true,
      maxAge: '1y',
      fallthrough: false,
    }),
  );
  await app.listen(process.env.PORT ?? 3002);
}
await bootstrap();
