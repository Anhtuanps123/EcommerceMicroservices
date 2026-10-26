import { Module } from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service.js';
import { OrderController } from './order.controller.js';

@Module({
  controllers: [OrderController],
  providers: [ProxyService],
})
export class OrderModule {}
