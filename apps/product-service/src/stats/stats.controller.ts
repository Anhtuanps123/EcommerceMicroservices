import { Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { InternalGuard } from '../auth/internal.guard.js';
import { StatsService } from './stats.service.js';

@Controller('internal/products/stats')
@UseGuards(InternalGuard)
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  @Post('resync')
  @HttpCode(200)
  resync() {
    return this.stats.resync();
  }
}
