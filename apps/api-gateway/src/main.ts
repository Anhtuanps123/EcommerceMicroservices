import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { assertProductionSecrets } from '@ecommerce/shared';
import helmet from 'helmet';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { AppModule, ObserveInstrument } from './app.module.js';
import { requestLogger } from './logging/request-logger.js';

async function bootstrap() {
  assertProductionSecrets(process.env);
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });

  // req.ip lấy từ X-Forwarded-For chỉ khi request đến từ proxy tin cậy (web container, Caddy trong mạng nội bộ) → rate limit đúng từng khách
  app.set('trust proxy', process.env.TRUST_PROXY ?? 'loopback, uniquelocal');
  // Ảnh /uploads được web ở origin khác (:3005 / domain web) nhúng → cho phép cross-origin
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(requestLogger);

  // CORS chỉ cho frontend trong CORS_ORIGINS (cách nhau dấu phẩy); preflight OPTIONS trả 204 tại Gateway.
  // Áp dụng cả /socket.io (Realtime không tự bật CORS)
  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()) ?? [],
    allowedHeaders: ['Authorization', 'Content-Type'],
    exposedHeaders: ['x-request-id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After'],
    maxAge: 600,
  });

  // Socket.IO (polling + WebSocket upgrade) → Realtime Service
  const realtime = createProxyMiddleware({ target: process.env.REALTIME_SERVICE_URL, pathFilter: '/socket.io' });
  app.use(realtime);

  const server = await app.listen(process.env.PORT ?? 3000);
  server.on('upgrade', realtime.upgrade);
}
await bootstrap();
