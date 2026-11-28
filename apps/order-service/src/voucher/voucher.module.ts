import { Global, Module } from '@nestjs/common';
import { VoucherController } from './voucher.controller.js';
import { VoucherService } from './voucher.service.js';

@Global()
@Module({
  controllers: [VoucherController],
  providers: [VoucherService],
  exports: [VoucherService],
})
export class VoucherModule {}
