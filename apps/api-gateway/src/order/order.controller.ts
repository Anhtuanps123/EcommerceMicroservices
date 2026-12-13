import { All, Controller, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { ProxyService } from '../proxy/proxy.service.js';

@Controller()
export class OrderController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  @All(['cart{/*path}', 'orders{/*path}', 'vouchers{/*path}', 'reviews{/*path}', 'returns{/*path}', 'recommendations{/*path}', 'payments{/*path}'])
  forward(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.config.getOrThrow('ORDER_SERVICE_URL'), req, res);
  }
}
