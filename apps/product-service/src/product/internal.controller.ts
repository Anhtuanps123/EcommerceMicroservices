import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { InternalGuard } from '../auth/internal.guard.js';
import { LookupProductsDto, ReleaseStockDto, ReservationDto, StockDto } from './dto/stock.dto.js';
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

  @Post('confirm')
  @HttpCode(204)
  confirm(@Body() dto: ReservationDto) {
    return this.productService.confirmReservation(dto.reservationId);
  }

  @Post('release-reservation')
  @HttpCode(204)
  releaseReservation(@Body() dto: ReservationDto) {
    return this.productService.releaseReservation(dto.reservationId);
  }

  @Post('lookup')
  @HttpCode(200)
  lookup(@Body() dto: LookupProductsDto) {
    return this.productService.lookup(dto.ids);
  }
}
