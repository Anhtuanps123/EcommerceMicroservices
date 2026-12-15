import { All, Controller, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { ProxyService } from '../proxy/proxy.service.js';

// Chat (10.9) → Realtime Service (lưu tin trong chat_db)
@Controller()
export class ChatController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  @All('chat{/*path}')
  forward(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(this.config.getOrThrow('REALTIME_SERVICE_URL'), req, res);
  }
}
