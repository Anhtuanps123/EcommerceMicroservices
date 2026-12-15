import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ORDER_EXCHANGE, ORDER_STATUS_CHANGED, REVIEW_CREATED } from '@ecommerce/shared';
import amqp, { type AmqpConnectionManager, type Channel, type ChannelWrapper } from 'amqp-connection-manager';
import { StatsService } from './stats.service.js';

const QUEUE = 'product.stats';

// Queue durable dùng chung mọi instance Product (mỗi event xử lý 1 lần), ack sau khi ghi DB → không mất event khi Product tắt
@Injectable()
export class StatsConsumer implements OnModuleDestroy {
  private readonly logger = new Logger(StatsConsumer.name);
  private readonly connection: AmqpConnectionManager;
  private readonly channel: ChannelWrapper;

  constructor(config: ConfigService, stats: StatsService) {
    this.connection = amqp.connect(config.getOrThrow<string>('RABBITMQ_URL'));
    this.connection.on('disconnect', ({ err }) => this.logger.warn(`RabbitMQ disconnected: ${err?.message}`));
    this.channel = this.connection.createChannel({
      setup: async (ch: Channel) => {
        await ch.assertExchange(ORDER_EXCHANGE, 'topic', { durable: true });
        await ch.assertQueue(QUEUE, { durable: true });
        await ch.bindQueue(QUEUE, ORDER_EXCHANGE, ORDER_STATUS_CHANGED);
        await ch.bindQueue(QUEUE, ORDER_EXCHANGE, REVIEW_CREATED);
        await ch.prefetch(10);
        await ch.consume(QUEUE, async (msg) => {
          if (!msg) return;
          let event: object;
          try {
            event = JSON.parse(msg.content.toString());
          } catch {
            this.logger.error(`Invalid message ${msg.fields.routingKey}, dropped`);
            return ch.nack(msg, false, false);
          }
          try {
            await stats.apply(msg.fields.routingKey, event);
            ch.ack(msg);
          } catch (error) {
            // DB lỗi → trả lại queue sau 5s (tránh vòng lặp nóng)
            this.logger.warn(`Stats ${msg.fields.routingKey} retry: ${(error as Error).message}`);
            setTimeout(() => ch.nack(msg, false, true), 5_000);
          }
        });
      },
    });
  }

  async onModuleDestroy() {
    await this.channel.close();
    await this.connection.close();
  }
}
