import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ORDER_EXCHANGE } from '@ecommerce/shared';
import amqp, { type AmqpConnectionManager, type Channel, type ChannelWrapper } from 'amqp-connection-manager';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

// Transactional outbox → topic exchange `orders`; tự reconnect, event nằm trong DB tới khi RabbitMQ xác nhận
@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private readonly connection: AmqpConnectionManager;
  private readonly channel: ChannelWrapper;
  private timer?: ReturnType<typeof setInterval>;
  private reportTimer?: ReturnType<typeof setInterval>;
  private draining = false;

  constructor(config: ConfigService, private readonly prisma: PrismaService) {
    this.connection = amqp.connect(config.getOrThrow<string>('RABBITMQ_URL'));
    this.connection.on('disconnect', ({ err }) => this.logger.warn(`RabbitMQ disconnected: ${err?.message}`));
    this.channel = this.connection.createChannel({
      json: true,
      setup: async (ch: Channel) => {
        await ch.assertExchange(ORDER_EXCHANGE, 'topic', { durable: true });
      },
    });
  }

  // Gọi bên trong cùng transaction với thay đổi trạng thái Order/Return.
  enqueue(tx: Pick<Prisma.TransactionClient, 'outboxEvent'>, routingKey: string, payload: object) {
    return tx.outboxEvent.create({ data: { routingKey, payload: payload as Prisma.InputJsonValue } });
  }

  onModuleInit() {
    this.timer = setInterval(() => void this.drain(), 2_000);
    this.timer.unref();
    this.reportTimer = setInterval(() => void this.report(), 60_000);
    this.reportTimer.unref();
    void this.drain();
  }

  // Dọn event đã gửi > 7 ngày + log chỉ số (pending, thử lại ≥ 5 lần, tuổi event cũ nhất)
  private async report() {
    try {
      const { count: removed } = await this.prisma.outboxEvent.deleteMany({ where: { publishedAt: { lt: new Date(Date.now() - 7 * 86_400_000) } } });
      const [pending, failing, oldest] = await Promise.all([
        this.prisma.outboxEvent.count({ where: { publishedAt: null } }),
        this.prisma.outboxEvent.count({ where: { publishedAt: null, attempts: { gte: 5 } } }),
        this.prisma.outboxEvent.findFirst({ where: { publishedAt: null }, orderBy: { createdAt: 'asc' }, select: { createdAt: true } }),
      ]);
      const oldestAge = oldest ? Math.round((Date.now() - oldest.createdAt.getTime()) / 1000) : 0;
      const message = `Outbox pending=${pending} failing=${failing} oldestAge=${oldestAge}s removed=${removed}`;
      if (failing || oldestAge > 300) this.logger.warn(message);
      else if (pending || removed) this.logger.log(message);
    } catch (error) {
      this.logger.error(`Outbox report failed: ${(error as Error).message}`);
    }
  }

  private async drain() {
    if (this.draining) return;
    this.draining = true;
    try {
      const rows = await this.prisma.outboxEvent.findMany({
        where: { publishedAt: null, nextAttemptAt: { lte: new Date() } },
        orderBy: { createdAt: 'asc' }, take: 50,
      });
      for (const row of rows) {
        try {
          await this.channel.publish(ORDER_EXCHANGE, row.routingKey, { ...(row.payload as object), eventId: row.id }, { persistent: true, contentType: 'application/json', messageId: row.id, timeout: 5_000 });
          await this.prisma.outboxEvent.updateMany({ where: { id: row.id, publishedAt: null }, data: { publishedAt: new Date() } });
        } catch (error) {
          const delay = Math.min(60_000, 1_000 * 2 ** Math.min(row.attempts, 6));
          await this.prisma.outboxEvent.update({ where: { id: row.id }, data: { attempts: { increment: 1 }, nextAttemptAt: new Date(Date.now() + delay) } });
          this.logger.warn(`Outbox ${row.id} retry: ${(error as Error).message}`);
          break; // RabbitMQ lỗi → các dòng còn lại để lượt sau, không chờ timeout từng dòng
        }
      }
    } catch (error) {
      this.logger.error(`Outbox drain failed: ${(error as Error).message}`);
    } finally {
      this.draining = false;
    }
  }

  async onModuleDestroy() {
    clearInterval(this.timer);
    clearInterval(this.reportTimer);
    await this.connection.close();
  }
}
