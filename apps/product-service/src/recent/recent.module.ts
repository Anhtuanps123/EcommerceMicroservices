import { Module } from '@nestjs/common';
import { RecentController } from './recent.controller.js';
import { RecentService } from './recent.service.js';

@Module({
  controllers: [RecentController],
  providers: [RecentService],
})
export class RecentModule {}
