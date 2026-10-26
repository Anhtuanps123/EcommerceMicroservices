import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CartService } from './cart.service.js';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto.js';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  get(@Req() req: { user: JwtPayload }) {
    return this.cartService.get(req.user.sub);
  }

  @Post('items')
  addItem(@Body() dto: AddCartItemDto, @Req() req: { user: JwtPayload }) {
    return this.cartService.addItem(req.user.sub, dto);
  }

  @Patch('items/:productId')
  updateItem(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateCartItemDto,
    @Req() req: { user: JwtPayload },
  ) {
    return this.cartService.updateItem(req.user.sub, productId, dto.quantity);
  }

  @Delete('items/:productId')
  @HttpCode(204)
  removeItem(@Param('productId', ParseUUIDPipe) productId: string, @Req() req: { user: JwtPayload }) {
    return this.cartService.removeItem(req.user.sub, productId);
  }

  @Delete()
  @HttpCode(204)
  clear(@Req() req: { user: JwtPayload }) {
    return this.cartService.clear(req.user.sub);
  }
}
