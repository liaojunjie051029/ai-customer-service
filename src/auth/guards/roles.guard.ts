import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRole = this.reflector.getAllAndOverride<string>('role', [
      context.getHandler(),
      context.getClass(),
    ]);
    // 没设 @Roles 说明任何登录用户都能访问
    if (!requiredRole) return true;

    const { user } = context.switchToHttp().getRequest();
    return user.role === requiredRole;
  }
}
