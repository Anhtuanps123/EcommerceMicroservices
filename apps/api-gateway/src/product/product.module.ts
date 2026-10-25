import { Module } from '@nestjs/common';
import { ProxyService } from '../proxy/proxy.service.js';
import { ProductController } from './product.controller.js';

@Module({
  controllers: [ProductController],
  providers: [ProxyService],
})
export class ProductModule {}
