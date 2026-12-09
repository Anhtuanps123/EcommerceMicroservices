import { Injectable, Logger, NestMiddleware, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';
import { Redis } from 'ioredis';

const WINDOW = 60;
const STRICT_PATHS = ['/auth/login', '/auth/register', '/auth/forgot-password', '/auth/reset-password', '/auth/password'];

// Fixed window theo IP, đếm trong Redis (nhiều instance Gateway dùng chung bộ đếm)
// Route auth nhạy cảm (chống brute force) dùng limit riêng; Redis lỗi → không chặn
@Injectable()
export class RateLimitMiddleware implements NestMiddleware, OnModuleDestroy {
  private readonly logger = new Logger(RateLimitMiddleware.name);
  private readonly redis: Redis;
  private readonly limit: number;
  private readonly authLimit: number;
  private readonly mediaLimit: number;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), { enableOfflineQueue: false, maxRetriesPerRequest: 1 });
    this.redis.on('error', (e) => this.logger.warn(`Redis error: ${e.message}`));
    this.limit = Number(config.get('RATE_LIMIT') ?? 300);
    this.authLimit = Number(config.get('AUTH_RATE_LIMIT') ?? 20);
    this.mediaLimit = Number(config.get('MEDIA_UPLOAD_RATE_LIMIT') ?? 20);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const path = req.originalUrl.split('?')[0].toLowerCase().replace(/\/+$/, ''); // Express không phân biệt hoa/thường, / cuối
    const strict = STRICT_PATHS.includes(path);
    const media = path === '/media/images';
    const limit = media ? this.mediaLimit : strict ? this.authLimit : this.limit;
    const window = Math.floor(Date.now() / 1000 / WINDOW);
    const key = `ratelimit:${media ? 'media' : strict ? 'auth' : 'all'}:${req.ip}:${window}`;

    const result = await this.redis.multi().incr(key).expire(key, WINDOW).exec().catch(() => null);
    const count = result?.[0]?.[1] as number | undefined;
    if (count === undefined) return next();

    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - count));
    if (count <= limit) return next();

    res.setHeader('Retry-After', (window + 1) * WINDOW - Math.floor(Date.now() / 1000));
    res.status(429).json({ statusCode: 429, message: 'Too many requests' });
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
