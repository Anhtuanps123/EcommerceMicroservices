import { Global, Module } from '@nestjs/common';
import { ProductClient } from './product.client.js';

@Global()
@Module({
  providers: [ProductClient],
  exports: [ProductClient],
})
export class ProductModule {}
