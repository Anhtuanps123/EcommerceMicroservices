import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, ParseEnumPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import type { JwtPayload } from '@ecommerce/shared';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreatePaymentDto } from './dto/payment.dto.js';
import { PaymentService, type Gateway } from './payment.service.js';

@Controller('payments')
export class PaymentController {
  constructor(private readonly payments: PaymentService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  create(@Body() dto: CreatePaymentDto, @Req() req: { user: JwtPayload; ip?: string }) {
    return this.payments.create(req.user.sub, dto, req.ip?.replace(/^::ffff:/, '') || '127.0.0.1');
  }

  // IPN (cổng gọi server-to-server, public, xác thực bằng chữ ký)
  @Get('vnpay/ipn')
  vnpayIpn(@Query() query: Record<string, string>) {
    return this.payments.vnpayIpn(query);
  }

  @Post('momo/ipn')
  @HttpCode(204)
  momoIpn(@Body() body: Record<string, string | number>) {
    return this.payments.momoIpn(body);
  }

  // Web gửi lại tham số Return URL (public, xác thực bằng chữ ký)
  @Post('return/:gateway')
  @HttpCode(200)
  handleReturn(@Param('gateway', new ParseEnumPipe(['vnpay', 'momo'])) gateway: Gateway, @Body() params: Record<string, string>) {
    return this.payments.handleReturn(gateway, params);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: { user: JwtPayload }) {
    return this.payments.findOne(id, req.user.sub);
  }
}
