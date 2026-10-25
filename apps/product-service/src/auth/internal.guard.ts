import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Chỉ cho service nội bộ (Order Service) gọi, kèm header x-internal-key
@Injectable()
export class InternalGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext) {
    const key = context.switchToHttp().getRequest().headers['x-internal-key'];
    if (key !== this.config.getOrThrow('INTERNAL_API_KEY')) throw new UnauthorizedException();
    return true;
  }
}
