import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  async forward(baseUrl: string, req: Request, res: Response) {
    const upstream = await fetch(baseUrl + req.originalUrl, {
      method: req.method,
      headers: {
        'content-type': 'application/json',
        ...(req.headers.authorization && { authorization: req.headers.authorization }),
      },
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : JSON.stringify(req.body),
      redirect: 'manual',
    }).catch(() => {
      throw new ServiceUnavailableException('Service unavailable');
    });

    const location = upstream.headers.get('location');
    if (location) res.location(location);
    res.status(upstream.status).type(upstream.headers.get('content-type') ?? 'json').send(await upstream.text());
  }
}
