import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CartService } from './cart.service.js';
import { AddCartItemDto, MergeCartDto, SelectCartItemsDto, UpdateCartItemDto } from './dto/cart.dto.js';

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

  @Post('merge')
  @HttpCode(200)
  merge(@Body() dto: MergeCartDto, @Req() req: { user: JwtPayload }) {
    return this.cartService.merge(req.user.sub, dto);
  }

  @Patch('selection')
  select(@Body() dto: SelectCartItemsDto, @Req() req: { user: JwtPayload }) {
    return this.cartService.select(req.user.sub, dto);
  }

  @Patch('items/:productId')
  updateItem(
    @Param('productId', ParseUUIDPipe) productId: string,
    @Query('variantId') variantId: string | undefined,
    @Body() dto: UpdateCartItemDto,
    @Req() req: { user: JwtPayload },
  ) {
    return this.cartService.updateItem(req.user.sub, productId, dto.quantity, variantId);
  }

  @Delete('items/:productId')
  @HttpCode(204)
  removeItem(@Param('productId', ParseUUIDPipe) productId: string, @Query('variantId') variantId: string | undefined, @Req() req: { user: JwtPayload }) {
    return this.cartService.removeItem(req.user.sub, productId, variantId);
  }

  @Delete()
  @HttpCode(204)
  clear(@Req() req: { user: JwtPayload }) {
    return this.cartService.clear(req.user.sub);
  }
}
