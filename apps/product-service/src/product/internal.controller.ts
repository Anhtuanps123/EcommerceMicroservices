import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { InternalGuard } from '../auth/internal.guard.js';
import { ReleaseStockDto, StockDto } from './dto/stock.dto.js';
import { ProductService } from './product.service.js';

// API nội bộ cho Order Service, Gateway không proxy /internal
@Controller('internal/products')
@UseGuards(InternalGuard)
export class InternalController {
  constructor(private readonly productService: ProductService) {}

  @Post('reserve')
  @HttpCode(200)
  reserve(@Body() dto: StockDto) {
    return this.productService.reserve(dto);
  }

  @Post('release')
  @HttpCode(204)
  release(@Body() dto: ReleaseStockDto) {
    return this.productService.release(dto);
  }
}
