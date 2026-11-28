import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { Roles } from '../auth/roles.guard.js';
import { CreateReviewDto, ReplyReviewDto, ReviewQuery } from './dto/review.dto.js';
import { ReviewService } from './review.service.js';

@Controller('reviews')
export class ReviewController {
  constructor(private readonly reviewService: ReviewService) {}

  @Get()
  list(@Query() query: ReviewQuery) {
    return this.reviewService.listByProduct(query);
  }

  @Get('seller')
  @Roles('SELLER', 'ADMIN')
  listSeller(@Query() query: ReviewQuery, @Req() req: { user: JwtPayload }) {
    return this.reviewService.listBySeller(query, req.user);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreateReviewDto, @Req() req: { user: JwtPayload }) {
    return this.reviewService.create(dto, req.user.sub);
  }

  @Post(':id/reply')
  @Roles('SELLER', 'ADMIN')
  reply(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ReplyReviewDto, @Req() req: { user: JwtPayload }) {
    return this.reviewService.reply(id, dto, req.user);
  }
}
