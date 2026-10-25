import { Module } from '@nestjs/common';
import { InternalController } from './internal.controller.js';
import { ProductController } from './product.controller.js';
import { ProductService } from './product.service.js';

@Module({
  controllers: [ProductController, InternalController],
  providers: [ProductService],
})
export class ProductModule {}
