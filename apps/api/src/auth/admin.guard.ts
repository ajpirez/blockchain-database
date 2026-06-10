import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly jwt: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token requerido');
    }
    try {
      const payload = this.jwt.verify<{ role?: string }>(header.slice(7));
      if (payload.role !== 'admin') {
        throw new UnauthorizedException('Se requiere rol admin');
      }
      return true;
    } catch {
      throw new UnauthorizedException('Token inválido');
    }
  }
}
