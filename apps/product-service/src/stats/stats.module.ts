import { Module } from '@nestjs/common';
import { StatsConsumer } from './stats.consumer.js';
import { StatsController } from './stats.controller.js';
import { StatsService } from './stats.service.js';

@Module({ controllers: [StatsController], providers: [StatsService, StatsConsumer] })
export class StatsModule {}
