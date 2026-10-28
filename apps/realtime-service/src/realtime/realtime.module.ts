import { Module } from '@nestjs/common';
import { OrderEventsConsumer } from './order-events.consumer.js';
import { RealtimeGateway } from './realtime.gateway.js';

@Module({
  providers: [RealtimeGateway, OrderEventsConsumer],
})
export class RealtimeModule {}
