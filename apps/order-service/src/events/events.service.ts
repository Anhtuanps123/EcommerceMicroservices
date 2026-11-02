import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ORDER_EXCHANGE } from '@ecommerce/shared';
import amqp, { type AmqpConnectionManager, type Channel, type ChannelWrapper } from 'amqp-connection-manager';

// Publish event lên topic exchange `orders`; tự reconnect, RabbitMQ chết thì message chờ trong RAM
@Injectable()
export class EventsService implements OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private readonly connection: AmqpConnectionManager;
  private readonly channel: ChannelWrapper;

  constructor(config: ConfigService) {
    this.connection = amqp.connect(config.getOrThrow<string>('RABBITMQ_URL'));
    this.connection.on('disconnect', ({ err }) => this.logger.warn(`RabbitMQ disconnected: ${err?.message}`));
    this.channel = this.connection.createChannel({
      json: true,
      setup: async (ch: Channel) => {
        await ch.assertExchange(ORDER_EXCHANGE, 'topic', { durable: true });
      },
    });
  }

  // Không await: request không bị chậm/lỗi vì RabbitMQ
  publish(routingKey: string, payload: object) {
    this.channel
      .publish(ORDER_EXCHANGE, routingKey, payload, { persistent: true, contentType: 'application/json' })
      .catch((err: Error) => this.logger.error(`Publish ${routingKey} failed: ${err.message}`));
  }

  async onModuleDestroy() {
    await this.connection.close();
  }
}
