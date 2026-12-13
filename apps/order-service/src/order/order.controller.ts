import { Body, Controller, Get, Headers, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.guard.js';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/order.dto.js';
import { OrderService } from './order.service.js';
import { CartService } from '../cart/cart.service.js';

@Controller('orders')
export class OrderController {
  constructor(
    private readonly orderService: OrderService,
    private readonly cartService: CartService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Req() req: { user: JwtPayload; headers: { authorization?: string } }, @Body() dto: CreateOrderDto, @Headers('idempotency-key') idempotencyKey?: string) {
    return this.orderService.create(req.user.sub, dto, req.headers.authorization, idempotencyKey);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  findMine(@Query() query: ListOrdersQuery, @Req() req: { user: JwtPayload }) {
    return this.orderService.list({ buyerId: req.user.sub }, query);
  }

  @Get('seller')
  @Roles('SELLER', 'ADMIN')
  findSeller(@Query() query: ListOrdersQuery, @Req() req: { user: JwtPayload }) {
    return this.orderService.list({ sellerId: req.user.sub }, query);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.orderService.findOne(id, req.user);
  }

  // Mua lại: thêm item còn bán vào giỏ → { added, skipped }
  @Post(':id/reorder')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  reorder(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.cartService.reorder(req.user.sub, id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderStatusDto, @Req() req: { user: JwtPayload }) {
    return this.orderService.updateStatus(id, dto, req.user);
  }
}
