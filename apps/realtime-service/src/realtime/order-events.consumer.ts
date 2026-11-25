import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ORDER_EXCHANGE, type OrderEvent } from '@ecommerce/shared';
import amqp, { type AmqpConnectionManager, type Channel } from 'amqp-connection-manager';
import { RealtimeGateway } from './realtime.gateway.js';

// Nhận event order.* + return.* từ RabbitMQ → push tới buyer + seller của đơn.
// Queue exclusive riêng từng instance: mỗi instance nhận đủ event để push cho socket của nó.
@Injectable()
export class OrderEventsConsumer implements OnModuleDestroy {
  private readonly logger = new Logger(OrderEventsConsumer.name);
  private readonly connection: AmqpConnectionManager;

  constructor(config: ConfigService, gateway: RealtimeGateway) {
    this.connection = amqp.connect(config.getOrThrow<string>('RABBITMQ_URL'));
    this.connection.on('disconnect', ({ err }) => this.logger.warn(`RabbitMQ disconnected: ${err?.message}`));
    this.connection.createChannel({
      setup: async (ch: Channel) => {
        await ch.assertExchange(ORDER_EXCHANGE, 'topic', { durable: true });
        const { queue } = await ch.assertQueue('', { exclusive: true });
        await ch.bindQueue(queue, ORDER_EXCHANGE, 'order.*');
        await ch.bindQueue(queue, ORDER_EXCHANGE, 'return.*');
        await ch.consume(
          queue,
          (msg) => {
            if (!msg) return;
            try {
              const event: OrderEvent = JSON.parse(msg.content.toString());
              gateway.notify([event.buyerId, event.sellerId], msg.fields.routingKey, event);
            } catch (err) {
              this.logger.error(`Invalid message ${msg.fields.routingKey}: ${(err as Error).message}`);
            }
          },
          { noAck: true },
        );
      },
    });
  }

  async onModuleDestroy() {
    await this.connection.close();
  }
}
