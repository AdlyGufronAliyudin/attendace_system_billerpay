import {
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { Redis } from 'ioredis';
import { RedisService } from '../redis/redis.service.js';
import { AuthService } from './auth.service.js';

@WebSocketGateway({
  namespace: '/auth',
  cors: {
    origin: process.env.ADMIN_ORIGIN ?? 'http://localhost:3000',
  },
})
export class AuthGateway
  implements
  OnGatewayConnection,
  OnModuleInit,
  OnModuleDestroy {
  @WebSocketServer()
  server: Server;

  private subscriber: Redis;

  constructor(
    private readonly jwt: JwtService,
    private readonly auth: AuthService,
    private readonly redis: RedisService,
  ) { }

  async onModuleInit() {
    this.subscriber = this.redis.getClient().duplicate();

    await this.subscriber.subscribe('auth:events');

    this.subscriber.on('message', (_channel: string, message: string) => {
      try {
        const event = JSON.parse(message);

        if (
          typeof event.sessionId === 'string' &&
          typeof event.event === 'string'
        ) {
          this.server
            .to(`session:${event.sessionId}`)
            .emit(event.event, {
              event: event.event,
              message:
                event.event === 'auth.session.replaced'
                  ? 'Akun Anda telah digunakan pada perangkat lain.'
                  : 'Session Anda telah berakhir.',
            });
        }
      } catch {
      }
    });
  }

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.accessToken;

      if (typeof token !== 'string') {
        client.disconnect(true);
        return;
      }

      const payload = await this.jwt.verifyAsync(token);

      if (
        !Number.isInteger(payload.sub) ||
        typeof payload.sid !== 'string'
      ) {
        client.disconnect(true);
        return;
      }

      await this.auth.validateAccessSession(
        payload.sub,
        payload.sid,
        false,
      );

      await client.join(`session:${payload.sid}`);
    } catch {
      client.disconnect(true);
    }
  }

  async onModuleDestroy() {
    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }
}
