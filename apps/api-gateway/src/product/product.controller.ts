import { All, Controller, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { ProxyService } from '../proxy/proxy.service.js';

@Controller()
export class ProductController {
  constructor(
    private readonly proxy: ProxyService,
    private readonly config: ConfigService,
  ) {}

  @All([
    'products{/*path}',
    'categories{/*path}',
    'media{/*path}',
    'uploads{/*path}',
    'wishlist{/*path}',
    'recent{/*path}',
  ])
  forward(@Req() req: Request, @Res() res: Response) {
    return this.proxy.forward(
      this.config.getOrThrow('PRODUCT_SERVICE_URL'),
      req,
      res,
    );
  }
}
