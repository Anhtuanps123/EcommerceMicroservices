import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RECENT_LIMIT, RecentService } from './recent.service.js';

class RecentQuery {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(RECENT_LIMIT) limit = RECENT_LIMIT;
}

class MergeRecentDto {
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(RECENT_LIMIT) @IsUUID('all', { each: true })
  productIds!: string[];
}

@Controller('recent')
@UseGuards(JwtAuthGuard)
export class RecentController {
  constructor(private readonly recent: RecentService) {}

  @Get()
  findAll(@Query() { limit }: RecentQuery, @Req() req: { user: JwtPayload }) {
    return this.recent.findAll(req.user.sub, limit);
  }

  @Post('merge')
  @HttpCode(200)
  merge(@Body() dto: MergeRecentDto, @Req() req: { user: JwtPayload }) {
    return this.recent.merge(req.user.sub, dto.productIds);
  }

  @Put(':productId')
  record(@Param('productId', ParseUUIDPipe) productId: string, @Req() req: { user: JwtPayload }) {
    return this.recent.record(req.user.sub, productId);
  }

  @Delete()
  @HttpCode(204)
  clear(@Req() req: { user: JwtPayload }) {
    return this.recent.clear(req.user.sub);
  }
}
