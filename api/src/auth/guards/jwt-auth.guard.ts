import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from '../auth.service.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    const authorization = request.headers.authorization;

    if (
      typeof authorization !== 'string' ||
      !authorization.startsWith('Bearer ')
    ) {
      throw new UnauthorizedException('Access token required');
    }

    const token = authorization.slice(7);

    let payload: {
      sub: number;
      sid: string;
      role: string;
    };

    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    if (
      !Number.isInteger(payload.sub) ||
      typeof payload.sid !== 'string' ||
      typeof payload.role !== 'string'
    ) {
      throw new UnauthorizedException('Invalid access token');
    }

    const result = await this.auth.validateAccessSession(
      payload.sub,
      payload.sid,
      true,
    );

    if (result.user.role !== payload.role) {
      throw new UnauthorizedException('Access token is outdated');
    }

    request.user = {
      id: result.user.id,
      username: result.user.username,
      nama: result.user.nama,
      role: result.user.role,
      sessionId: result.sessionId,
    };

    return true;
  }
}
