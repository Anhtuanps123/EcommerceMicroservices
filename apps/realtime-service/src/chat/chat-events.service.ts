import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CHAT_EXCHANGE, type ChatEvent } from '@ecommerce/shared';
import amqp, { type AmqpConnectionManager, type Channel, type ChannelWrapper } from 'amqp-connection-manager';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

// Tin nhắn đã lưu DB → exchange `chat` → queue exclusive mỗi instance → socket room user:{buyerId|sellerId}
// RabbitMQ lỗi: tin vẫn lưu, client tải lại khi kết nối lại socket
@Injectable()
export class ChatEventsService implements OnModuleDestroy {
  private readonly logger = new Logger(ChatEventsService.name);
  private readonly connection: AmqpConnectionManager;
  private readonly channel: ChannelWrapper;

  constructor(config: ConfigService, gateway: RealtimeGateway) {
    this.connection = amqp.connect(config.getOrThrow<string>('RABBITMQ_URL'));
    this.channel = this.connection.createChannel({
      json: true,
      setup: async (ch: Channel) => {
        await ch.assertExchange(CHAT_EXCHANGE, 'topic', { durable: true });
        const { queue } = await ch.assertQueue('', { exclusive: true });
        await ch.bindQueue(queue, CHAT_EXCHANGE, 'chat.*');
        await ch.consume(queue, (msg) => {
          if (!msg) return;
          try {
            const event: ChatEvent = JSON.parse(msg.content.toString());
            gateway.notify([event.buyerId, event.sellerId], msg.fields.routingKey, event);
          } catch (err) {
            this.logger.error(`Invalid message ${msg.fields.routingKey}: ${(err as Error).message}`);
          }
        }, { noAck: true });
      },
    });
  }

  publish<T extends ChatEvent>(routingKey: string, event: T) {
    this.channel
      .publish(CHAT_EXCHANGE, routingKey, event, { timeout: 5_000 })
      .catch((err: Error) => this.logger.warn(`Publish ${routingKey} failed: ${err.message}`));
  }

  async onModuleDestroy() {
    await this.connection.close();
  }
}
