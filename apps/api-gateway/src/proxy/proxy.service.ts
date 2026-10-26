import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { JwtPayload } from '@ecommerce/shared';
import type { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  constructor(private readonly jwt: JwtService) {}

  async forward(baseUrl: string, req: Request, res: Response) {
    const user = await this.verify(req.headers.authorization);
    res.locals.userId = user?.sub;
    const upstream = await fetch(baseUrl + req.originalUrl, {
      method: req.method,
      headers: {
        'content-type': 'application/json',
        'x-request-id': req.headers['x-request-id'] as string,
        ...(user && {
          authorization: req.headers.authorization!,
          'x-user-id': user.sub,
          'x-user-email': user.email,
          'x-user-role': user.role,
        }),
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

  // Không có token → request public (service tự chặn route cần login); token sai/hết hạn → 401 ngay tại Gateway
  private async verify(authorization?: string) {
    if (!authorization) return null;
    const [type, token] = authorization.split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();
    try {
      return await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
