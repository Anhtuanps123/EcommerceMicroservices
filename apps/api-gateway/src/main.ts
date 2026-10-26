import { NestFactory } from '@nestjs/core';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { AppModule, ObserveInstrument } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  // Socket.IO (polling + WebSocket upgrade) → Realtime Service
  const realtime = createProxyMiddleware({ target: process.env.REALTIME_SERVICE_URL, pathFilter: '/socket.io' });
  app.use(realtime);

  const server = await app.listen(process.env.PORT ?? 3000);
  server.on('upgrade', realtime.upgrade);
}
await bootstrap();
