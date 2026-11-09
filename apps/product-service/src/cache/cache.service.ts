import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';

const TTL = 60;
const VERSION_KEY = 'products:version';

// Cache product: key gắn version, tăng version = xoá toàn bộ cache cũ (hết hạn theo TTL)
// Redis lỗi hoặc CACHE_ENABLED=false (so sánh load test) → bỏ qua cache, đọc thẳng DB
@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly redis: Redis;
  private readonly enabled: boolean;

  constructor(config: ConfigService) {
    this.redis = new Redis(config.getOrThrow<string>('REDIS_URL'), { enableOfflineQueue: false, maxRetriesPerRequest: 1 });
    this.redis.on('error', (e) => this.logger.warn(`Redis error: ${e.message}`));
    this.enabled = config.get('CACHE_ENABLED') !== 'false';
  }

  async wrap<T>(key: string, load: () => Promise<T>): Promise<T> {
    if (!this.enabled) return load();
    const fullKey = await this.redis
      .get(VERSION_KEY)
      .then((version) => `products:v${version ?? 0}:${key}`)
      .catch(() => null);
    if (!fullKey) return load();

    const cached = await this.redis.get(fullKey).catch(() => null);
    if (cached) return JSON.parse(cached) as T;

    const result = await load();
    await this.redis.set(fullKey, JSON.stringify(result), 'EX', TTL).catch(() => {});
    return result;
  }

  async invalidate() {
    await this.redis.incr(VERSION_KEY).catch(() => {});
  }

  onModuleDestroy() {
    this.redis.disconnect();
  }
}
