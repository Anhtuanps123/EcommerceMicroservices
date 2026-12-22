import {
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { callService, type JwtPayload } from '@ecommerce/shared';
import type { Request, Response } from 'express';

@Injectable()
export class ProxyService {
  private readonly logger = new Logger(ProxyService.name);
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async forward(baseUrl: string, req: Request, res: Response) {
    const user = await this.verify(req.headers.authorization);
    res.locals.userId = user?.sub;
    const isMultipart = req.is('multipart/form-data');
    const contentType = req.headers['content-type'];
    const init: RequestInit & { duplex?: 'half' } = {
      method: req.method,
      headers: {
        ...(contentType && { 'content-type': contentType }),
        'x-request-id': req.headers['x-request-id'] as string,
        ...(req.headers['idempotency-key'] && { 'idempotency-key': req.headers['idempotency-key'] as string }),
        ...(user && {
          authorization: req.headers.authorization!,
          'x-user-id': user.sub,
          'x-user-email': user.email,
          'x-user-role': user.role,
        }),
        ...(req.headers.cookie && { cookie: req.headers.cookie }),
      },
      body: ['GET', 'HEAD'].includes(req.method)
        ? undefined
        : isMultipart
          ? (req as unknown as BodyInit)
          : JSON.stringify(req.body),
      redirect: 'manual',
      signal: AbortSignal.timeout(req.originalUrl.startsWith('/chat/ai/messages') && req.method === 'POST' ? 70_000 : 10_000),
    };
    if (isMultipart) init.duplex = 'half';
    const upstream = await fetch(baseUrl + req.originalUrl, init).catch(() => {
      throw new ServiceUnavailableException('Service unavailable');
    });

    const location = upstream.headers.get('location');
    if (location) res.location(location);
    const setCookies = upstream.headers.getSetCookie();
    if (setCookies.length) res.setHeader('set-cookie', setCookies);
    const upstreamType =
      upstream.headers.get('content-type') ?? 'application/octet-stream';
    const cacheControl = upstream.headers.get('cache-control');
    if (cacheControl) res.setHeader('cache-control', cacheControl);
    res
      .status(upstream.status)
      .type(upstreamType)
      .send(Buffer.from(await upstream.arrayBuffer().catch(() => { throw new ServiceUnavailableException('Service unavailable'); })));
  }

  // Không có token → request public (service tự chặn route cần login); token sai/hết hạn → 401 ngay tại Gateway
  private async verify(authorization?: string) {
    if (!authorization) return null;
    const [type, token] = authorization.split(' ');
    if (type !== 'Bearer' || !token) throw new UnauthorizedException();
    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(token);
    } catch {
      throw new UnauthorizedException('Invalid token');
    }
    // JWT cũ (đổi mật khẩu / role) → sessionVersion không khớp → 401; Auth lỗi / treo → 503
    const response = await callService(`${this.config.getOrThrow('AUTH_SERVICE_URL')}/auth/internal/session/${payload.sub}`, {
      service: 'auth', timeoutMs: 3_000, retries: 1, logger: this.logger,
      headers: { 'x-internal-key': this.config.getOrThrow('INTERNAL_API_KEY') },
    }).catch(() => {
      throw new ServiceUnavailableException('Auth service unavailable');
    });
    if (response.status === 404) throw new UnauthorizedException('Invalid token');
    if (!response.ok) throw new ServiceUnavailableException('Auth service unavailable');
    const session = (await response.json().catch(() => { throw new ServiceUnavailableException('Auth service unavailable'); })) as { sessionVersion: number; role: string } | null;
    if (!session || session.sessionVersion !== payload.sessionVersion || session.role !== payload.role) {
      throw new UnauthorizedException('Invalid token');
    }
    return payload;
  }
}
