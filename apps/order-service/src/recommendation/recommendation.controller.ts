import { Controller, Get, Query } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { RecommendationService } from './recommendation.service.js';

class BoughtTogetherQuery {
  @Transform(({ value }) => (typeof value === 'string' ? value.split(',').filter(Boolean) : value))
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(30) @IsUUID('all', { each: true })
  productIds!: string[];

  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 12;
}

@Controller('recommendations')
export class RecommendationController {
  constructor(private readonly recommendations: RecommendationService) {}

  @Get('bought-together')
  boughtTogether(@Query() { productIds, limit }: BoughtTogetherQuery) {
    return this.recommendations.boughtTogether(productIds, limit);
  }
}
