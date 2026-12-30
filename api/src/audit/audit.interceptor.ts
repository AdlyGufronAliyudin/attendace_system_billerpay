import 'reflect-metadata';
import { CallHandler, ExecutionContext, HttpException, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Request } from 'express';
import { Observable, catchError, tap, throwError } from 'rxjs';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

const HTTP_CODE_METADATA = '__httpCode__';

type Actor = { id: number; nama: string; role: Role };
type AuditRequest = Request & { user?: Partial<Actor> };

const METHOD_ACTIONS: Record<string, string> = {
  POST: 'CREATE',
  PUT: 'UPDATE',
  PATCH: 'UPDATE',
  DELETE: 'DELETE',
};

const SUFFIX_ACTIONS: Record<string, string> = {
  review: 'REVIEW',
  cancel: 'CANCEL',
  status: 'STATUS',
};

const IGNORED_SEGMENTS = new Set(['bulk', 'admin']);
const SKIPPED_PATHS = new Set(['auth/refresh', 'auth/logout']);

function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (Object.values(Role) as string[]).includes(value);
}

function describeRequest(method: string, segments: string[]) {
  const named = segments.filter((segment) => !/^\d+$/.test(segment));
  if (named[0] === 'auth' && named[1] === 'login') return { action: 'LOGIN', entity: 'auth' };

  const last = named[named.length - 1];
  const suffixAction = SUFFIX_ACTIONS[last];
  const entityParts = (suffixAction ? named.slice(0, -1) : named).filter((segment) => !IGNORED_SEGMENTS.has(segment));

  return {
    action: suffixAction ?? METHOD_ACTIONS[method],
    entity: entityParts.slice(0, 2).join('/'),
  };
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<AuditRequest>();
    const method = request.method.toUpperCase();
    if (!METHOD_ACTIONS[method]) return next.handle();

    const segments = request.originalUrl.split('?')[0].split('/').filter(Boolean);
    const joined = segments.join('/');
    if (SKIPPED_PATHS.has(joined)) return next.handle();

    const { action, entity } = describeRequest(method, segments);
    if (!entity) return next.handle();

    const explicitStatus = Reflect.getMetadata(HTTP_CODE_METADATA, context.getHandler()) as number | undefined;
    const successStatus = explicitStatus ?? (method === 'POST' ? 201 : 200);
    const entityId = segments.map(Number).find((value) => Number.isInteger(value) && value > 0) ?? null;

    const record = (statusCode: number, result?: unknown) => {
      const actor = this.resolveActor(request, result);
      if (!actor) return;
      void this.write({
        actor,
        action,
        entity,
        entityId,
        method,
        path: `/${joined}`.slice(0, 255),
        statusCode,
        ipAddress: request.ip?.slice(0, 64) ?? null,
      });
    };

    return next.handle().pipe(
      tap((result) => record(successStatus, result)),
      catchError((error: unknown) => {
        record(error instanceof HttpException ? error.getStatus() : 500);
        return throwError(() => error);
      }),
    );
  }

  private resolveActor(request: AuditRequest, result: unknown): Actor | null {
    const candidate = request.user ?? (result as { user?: Partial<Actor> } | null)?.user;
    if (!candidate || !Number.isInteger(candidate.id) || typeof candidate.nama !== 'string' || !isRole(candidate.role)) {
      return null;
    }
    return { id: candidate.id as number, nama: candidate.nama, role: candidate.role };
  }

  private async write(entry: {
    actor: Actor;
    action: string;
    entity: string;
    entityId: number | null;
    method: string;
    path: string;
    statusCode: number;
    ipAddress: string | null;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: entry.actor.id,
          actorName: entry.actor.nama.slice(0, 100),
          actorRole: entry.actor.role,
          action: entry.action,
          entity: entry.entity.slice(0, 60),
          entityId: entry.entityId,
          method: entry.method,
          path: entry.path,
          statusCode: entry.statusCode,
          ipAddress: entry.ipAddress,
        },
      });
    } catch (error) {
      this.logger.error('Gagal menyimpan audit log', error instanceof Error ? error.stack : undefined);
    }
  }
}
