import { Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { WishlistService } from './wishlist.service.js';

class WishlistQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  @Get()
  findAll(@Query() { page, limit }: WishlistQuery, @Req() req: { user: JwtPayload }) {
    return this.wishlist.findAll(req.user.sub, page, limit);
  }

  @Get('ids')
  ids(@Req() req: { user: JwtPayload }) {
    return this.wishlist.ids(req.user.sub);
  }

  @Put(':productId')
  add(@Param('productId', ParseUUIDPipe) productId: string, @Req() req: { user: JwtPayload }) {
    return this.wishlist.add(req.user.sub, productId);
  }

  @Delete(':productId')
  @HttpCode(204)
  remove(@Param('productId', ParseUUIDPipe) productId: string, @Req() req: { user: JwtPayload }) {
    return this.wishlist.remove(req.user.sub, productId);
  }
}
