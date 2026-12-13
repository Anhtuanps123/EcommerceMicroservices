import { Module } from '@nestjs/common';
import { OrderController } from './order.controller.js';
import { OrderService } from './order.service.js';
import { CheckoutInternalController, ProductStatsInternalController } from './internal.controller.js';
import { CartModule } from '../cart/cart.module.js';

@Module({
  imports: [CartModule],
  controllers: [OrderController, CheckoutInternalController, ProductStatsInternalController],
  providers: [OrderService],
  exports: [OrderService],
})
export class OrderModule {}
