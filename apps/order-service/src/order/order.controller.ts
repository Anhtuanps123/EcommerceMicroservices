import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.guard.js';
import { CreateOrderDto, ListOrdersQuery, UpdateOrderStatusDto } from './dto/order.dto.js';
import { OrderService } from './order.service.js';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateOrderDto, @Req() req: { user: JwtPayload }) {
    return this.orderService.create(req.user.sub, dto);
  }

  @Post('preview')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  preview(@Req() req: { user: JwtPayload }) {
    return this.orderService.preview(req.user.sub);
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

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  updateStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateOrderStatusDto, @Req() req: { user: JwtPayload }) {
    return this.orderService.updateStatus(id, dto, req.user);
  }
}
