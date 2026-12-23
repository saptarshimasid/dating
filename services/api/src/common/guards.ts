import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLE_PERMISSIONS, type Permission, type UserRole } from '@vybeme/config';
import { verifyJwt } from './auth-crypto';
import { StoreService, type StoredUser } from './store.service';

export const PERMISSIONS_KEY = 'vybeme_required_permissions';
export const ROLES_KEY = 'vybeme_required_roles';

export const RequirePermissions = (...permissions: Permission[]) => SetMetadata(PERMISSIONS_KEY, permissions);
export const RequireRoles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): StoredUser => {
  const req = ctx.switchToHttp().getRequest();
  return req.user;
});

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly store: StoreService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const authHeader: string | undefined = req.headers?.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Authentication token required');
    }
    const token = authHeader.slice(7).trim();
    const payload = verifyJwt(token, 'access');
    if (!payload) {
      throw new UnauthorizedException('Invalid or expired session token');
    }
    const user = this.store.findUser(payload.sub);
    if (!user || user.accountStatus === 'DELETED') {
      throw new UnauthorizedException('Account not found or deleted');
    }
    if (user.accountStatus === 'SUSPENDED') {
      throw new ForbiddenException('Account is suspended. Contact Safety & Trust to appeal.');
    }
    req.user = user;
    req.permissions = ROLE_PERMISSIONS[user.role] || [];
    return true;
  }
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPerms = this.reflector.getAllAndOverride<Permission[]>(PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if ((!requiredPerms || requiredPerms.length === 0) && (!requiredRoles || requiredRoles.length === 0)) {
      return true;
    }
    const req = context.switchToHttp().getRequest();
    const user: StoredUser | undefined = req.user;
    if (!user) throw new UnauthorizedException();

    if (requiredRoles && requiredRoles.length > 0 && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(`Role ${user.role} cannot access this resource`);
    }
    if (requiredPerms && requiredPerms.length > 0) {
      const userPerms = new Set(ROLE_PERMISSIONS[user.role] || []);
      const ok = requiredPerms.every((p) => userPerms.has(p));
      if (!ok) {
        throw new ForbiddenException('Insufficient permissions for this operation');
      }
    }
    return true;
  }
}
