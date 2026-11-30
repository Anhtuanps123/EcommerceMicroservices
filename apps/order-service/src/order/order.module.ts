import { Module } from '@nestjs/common';
import { OrderController } from './order.controller.js';
import { OrderService } from './order.service.js';
import { CheckoutInternalController } from './internal.controller.js';

@Module({
  controllers: [OrderController, CheckoutInternalController],
  providers: [OrderService],
})
export class OrderModule {}
