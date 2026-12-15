import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { callService, ORDER_STATUS_CHANGED, REVIEW_CREATED, type OrderStatusChangedEvent, type ReviewCreatedEvent } from '@ecommerce/shared';
import { CacheService } from '../cache/cache.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type StatsEvent = { eventId?: string } & (Partial<OrderStatusChangedEvent> | Partial<ReviewCreatedEvent>);

// Thống kê đã bán / đánh giá (10.11): cập nhật từ event Order Service, không đọc order_db
@Injectable()
export class StatsService {
  private readonly logger = new Logger(StatsService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly config: ConfigService,
  ) {}

  // Ghi ProcessedEvent cùng transaction → event lặp bỏ qua; sp đã xoá → updateMany không lỗi
  // Không invalidate cache: list/detail tự cập nhật sau TTL 60s
  async apply(routingKey: string, event: StatsEvent) {
    const delivered = routingKey === ORDER_STATUS_CHANGED && 'to' in event && event.to === 'DELIVERED';
    const review = routingKey === REVIEW_CREATED ? (event as ReviewCreatedEvent) : undefined;
    if (!event.eventId || (!delivered && !review)) return false;
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.processedEvent.create({ data: { eventId: event.eventId! } });
        if (review) {
          await tx.$executeRaw`UPDATE "Product" SET "ratingSum" = "ratingSum" + ${review.rating}, "ratingCount" = "ratingCount" + 1,
            "ratingAvg" = ("ratingSum" + ${review.rating})::float8 / ("ratingCount" + 1) WHERE id = ${review.productId}`;
        } else {
          for (const item of (event as OrderStatusChangedEvent).items ?? []) {
            await tx.product.updateMany({ where: { id: item.productId }, data: { soldCount: { increment: item.quantity } } });
          }
        }
      });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return false;
      throw error;
    }
  }

  // Tính lại toàn bộ từ Order Service (dữ liệu có trước 10.11); chạy lúc ít đơn mới để không lệch với event đang xử lý
  async resync() {
    const response = await callService(`${this.config.getOrThrow('ORDER_SERVICE_URL')}/internal/product-stats`, {
      service: 'order', timeoutMs: 10_000, retries: 1, logger: this.logger,
      headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
    });
    if (!response.ok) throw new ServiceUnavailableException('Order Service unavailable');
    const stats = (await response.json()) as { productId: string; soldCount: number; ratingSum: number; ratingCount: number }[];
    await this.prisma.$transaction(async (tx) => {
      await tx.product.updateMany({ data: { soldCount: 0, ratingSum: 0, ratingCount: 0, ratingAvg: 0 } });
      for (const s of stats) {
        await tx.product.updateMany({
          where: { id: s.productId },
          data: { soldCount: s.soldCount, ratingSum: s.ratingSum, ratingCount: s.ratingCount, ratingAvg: s.ratingCount ? s.ratingSum / s.ratingCount : 0 },
        });
      }
    }, { timeout: 30_000 });
    await this.cache.invalidate();
    return { products: stats.length };
  }
}
