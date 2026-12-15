import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { assertProductionSecrets } from '@ecommerce/shared';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  assertProductionSecrets(process.env);
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  await app.listen(process.env.PORT ?? 3004);
}
await bootstrap();
