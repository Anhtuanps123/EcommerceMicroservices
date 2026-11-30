import { All, Controller, NotFoundException, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { ProxyService } from '../proxy/proxy.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  // API nội bộ giữa service (/auth/internal/*) không mở ra ngoài
  @All('internal{/*path}')
  internal() {
    throw new NotFoundException();
  }

  @All('*path')
  forward(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.config.getOrThrow('AUTH_SERVICE_URL'), req, res);
  }
}
