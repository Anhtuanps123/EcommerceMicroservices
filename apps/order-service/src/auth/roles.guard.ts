import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata, UseGuards, applyDecorators } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { JwtPayload, Role } from '@ecommerce/shared';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const ROLES_KEY = 'roles';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const roles = this.reflector.get<Role[]>(ROLES_KEY, context.getHandler());
    const user: JwtPayload = context.switchToHttp().getRequest().user;
    if (!roles.includes(user.role)) throw new ForbiddenException();
    return true;
  }
}

// Require JWT + one of the given roles
export const Roles = (...roles: Role[]) =>
  applyDecorators(SetMetadata(ROLES_KEY, roles), UseGuards(JwtAuthGuard, RolesGuard));
