import { Controller, Get, Param, ParseUUIDPipe, Post, Req, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OrderService } from './order.service.js';

@Controller('internal/checkout-attempts')
export class CheckoutInternalController {
  constructor(private readonly orders: OrderService, private readonly config: ConfigService) {}

  @Post(':id/reconcile')
  reconcile(@Param('id', ParseUUIDPipe) id: string, @Req() req: { headers: { 'x-internal-key'?: string } }) {
    if (req.headers['x-internal-key'] !== this.config.getOrThrow('INTERNAL_API_KEY')) throw new UnauthorizedException();
    return this.orders.reconcileAttempt(id);
  }
}

@Controller('internal/product-stats')
export class ProductStatsInternalController {
  constructor(private readonly orders: OrderService, private readonly config: ConfigService) {}

  @Get()
  stats(@Req() req: { headers: { 'x-internal-key'?: string } }) {
    if (req.headers['x-internal-key'] !== this.config.getOrThrow('INTERNAL_API_KEY')) throw new UnauthorizedException();
    return this.orders.productStats();
  }
}
