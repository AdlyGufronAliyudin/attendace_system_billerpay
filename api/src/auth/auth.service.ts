import {
  Injectable,
  UnauthorizedException,
  ServiceUnavailableException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';
import { LoginDto } from './dto/login.dto.js';
import * as argon2 from 'argon2';
import {
  createHash,
  randomBytes,
  randomUUID,
} from 'node:crypto';

const IDLE_TIMEOUT = 30 * 60;
const ABSOLUTE_TIMEOUT = 12 * 60 * 60;
const ACCESS_TOKEN_TTL = 15 * 60;

const SESSION_PREFIX = 'auth:session:';
const USER_PREFIX = 'auth:user:';
const USED_PREFIX = 'auth:session:used:';
const EVENT_CHANNEL = 'auth:events';

const CREATE_SESSION_SCRIPT = `
local oldSid = redis.call('GET', KEYS[1])

if oldSid then
  redis.call('DEL', ARGV[1] .. oldSid)
  redis.call('DEL', ARGV[2] .. oldSid)

  if oldSid ~= ARGV[3] then
    redis.call('PUBLISH', ARGV[9], cjson.encode({
      event = 'auth.session.replaced',
      sessionId = oldSid
    }))
  end
end

redis.call('HSET', KEYS[2],
  'userId', ARGV[4],
  'sessionId', ARGV[3],
  'refreshTokenHash', ARGV[5],
  'createdAt', ARGV[6],
  'lastActivityAt', ARGV[6],
  'absoluteExpiresAt', ARGV[7],
  'deviceInfo', ARGV[8]
)

redis.call('EXPIRE', KEYS[2], ARGV[10])
redis.call('EXPIRE', KEYS[3], ARGV[10])
redis.call('SET', KEYS[1], ARGV[3], 'EX', ARGV[10])

return oldSid or ''
`;

const ROTATE_REFRESH_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 0 then
  return 0
end

local currentHash = redis.call('HGET', KEYS[1], 'refreshTokenHash')

if currentHash == ARGV[1] then
  redis.call('SADD', KEYS[2], ARGV[1])
  redis.call('HSET', KEYS[1], 'refreshTokenHash', ARGV[2])

  redis.call('EXPIRE', KEYS[1], ARGV[3])
  redis.call('EXPIRE', KEYS[2], ARGV[3])

  if redis.call('GET', KEYS[3]) == ARGV[4] then
    redis.call('EXPIRE', KEYS[3], ARGV[3])
  end

  return 1
end

if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then
  redis.call('DEL', KEYS[1])
  redis.call('DEL', KEYS[2])

  if redis.call('GET', KEYS[3]) == ARGV[4] then
    redis.call('DEL', KEYS[3])
  end

  redis.call('PUBLISH', ARGV[5], cjson.encode({
    event = 'auth.session.revoked',
    sessionId = ARGV[4]
  }))

  return 2
end

return 0
`;

const TOUCH_SESSION_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 0 then
  return 0
end

if redis.call('GET', KEYS[3]) ~= ARGV[4] then
  return 0
end

local now = tonumber(ARGV[1])
local absoluteExpiry = tonumber(ARGV[2])

local ttl = math.min(
  tonumber(ARGV[3]),
  absoluteExpiry - now
)

if ttl <= 0 then
  return 0
end

redis.call('HSET', KEYS[1], 'lastActivityAt', now)
redis.call('EXPIRE', KEYS[1], ttl)
redis.call('EXPIRE', KEYS[2], ttl)
redis.call('EXPIRE', KEYS[3], ttl)

return 1
`;

const REVOKE_SESSION_SCRIPT = `
local userId = redis.call('HGET', KEYS[1], 'userId')

redis.call('DEL', KEYS[1])
redis.call('DEL', KEYS[2])

if userId and redis.call('GET', KEYS[3]) == ARGV[1] then
  redis.call('DEL', KEYS[3])
end

redis.call('PUBLISH', ARGV[2], cjson.encode({
  event = 'auth.session.revoked',
  sessionId = ARGV[1]
}))

return 1
`;

const DUMMY_ARGON2_HASH =
  '$argon2id$v=19$m=65536,t=3,p=4$dGhpc2lzYWR1bW15c2FsdA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly jwt: JwtService,
  ) { }

  private hash(value: string): string {
    return createHash('sha256').update(value).digest('hex');
  }

  private createRefreshToken(sessionId: string): string {
    return `${sessionId}.${randomBytes(48).toString('hex')}`;
  }

  private parseRefreshToken(token: string) {
    const separator = token.indexOf('.');

    if (separator <= 0) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    return {
      sessionId: token.slice(0, separator),
      secret: token.slice(separator + 1),
    };
  }

  private async redisOperation<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch {
      throw new ServiceUnavailableException(
        'Authentication service is temporarily unavailable',
      );
    }
  }

  private async issueAccessToken(
    userId: number,
    sessionId: string,
    role: string,
  ) {
    return this.jwt.signAsync({
      sub: userId,
      sid: sessionId,
      role,
    });
  }

  private async createSession(
    userId: number,
    role: string,
    deviceInfo: string,
  ) {
    const sessionId = randomUUID();
    const refreshToken = this.createRefreshToken(sessionId);
    const refreshHash = this.hash(
      refreshToken.slice(sessionId.length + 1),
    );

    const now = Math.floor(Date.now() / 1000);
    const absoluteExpiry = now + ABSOLUTE_TIMEOUT;

    const sessionKey = `${SESSION_PREFIX}${sessionId}`;
    const usedKey = `${USED_PREFIX}${sessionId}`;
    const userKey = `${USER_PREFIX}${userId}`;

    await this.redisOperation(() =>
      this.redis.getClient().eval(
        CREATE_SESSION_SCRIPT,
        3,
        userKey,
        sessionKey,
        usedKey,
        SESSION_PREFIX,
        USED_PREFIX,
        sessionId,
        userId.toString(),
        refreshHash,
        now.toString(),
        absoluteExpiry.toString(),
        deviceInfo,
        EVENT_CHANNEL,
        IDLE_TIMEOUT.toString(),
      ),
    );

    const accessToken = await this.issueAccessToken(
      userId,
      sessionId,
      role,
    );

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL,
    };
  }

  private async recordFailedLogin(ip: string) {
    const client = this.redis.getClient();
    const key = `auth:login:failed:${ip}`;

    const count = await this.redisOperation(() => client.incr(key));

    if (count === 1) {
      await this.redisOperation(() => client.expire(key, 900));
    }

    if (count >= 10) {
      throw new HttpException(
        'Too many login attempts. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async login(
    dto: LoginDto,
    ip: string,
    userAgent: string,
  ) {
    const username = dto.username.trim().toLowerCase();

    const attempts = await this.redisOperation(() =>
      this.redis.getClient().get(`auth:login:failed:${ip}`),
    );

    if (Number(attempts ?? 0) >= 10) {
      throw new HttpException(
        'Too many login attempts. Try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { username },
    });

    let validPassword = false;

    if (user && user.isActive) {
      try {
        validPassword = await argon2.verify(
          user.passwordHash,
          dto.password,
        );
      } catch {
        validPassword = false;
      }
    } else {
      try {
        await argon2.verify(DUMMY_ARGON2_HASH, dto.password);
      } catch {
        // Equalize timing when user does not exist or is inactive
      }
    }

    if (!user || !user.isActive || !validPassword) {
      await this.recordFailedLogin(ip);

      throw new UnauthorizedException('Invalid username or password');
    }

    await this.redisOperation(() =>
      this.redis.getClient().del(`auth:login:failed:${ip}`),
    );

    const deviceInfo = userAgent.slice(0, 255);

    const tokens = await this.createSession(
      user.id,
      user.role,
      deviceInfo,
    );

    return {
      ...tokens,
      user: {
        id: user.id,
        username: user.username,
        nama: user.nama,
        role: user.role,
      },
    };
  }

  async refresh(refreshToken: string) {
    const { sessionId, secret } =
      this.parseRefreshToken(refreshToken);

    const sessionKey = `${SESSION_PREFIX}${sessionId}`;
    const usedKey = `${USED_PREFIX}${sessionId}`;

    const session = await this.redisOperation(() =>
      this.redis.getClient().hgetall(sessionKey),
    );

    if (!session.userId) {
      throw new UnauthorizedException('Session is invalid');
    }

    const now = Math.floor(Date.now() / 1000);
    const lastActivity = Number(session.lastActivityAt);
    const absoluteExpiry = Number(session.absoluteExpiresAt);

    if (
      now - lastActivity >= IDLE_TIMEOUT ||
      now >= absoluteExpiry
    ) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException('Session expired');
    }

    const userId = Number(session.userId);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException('Account is inactive');
    }

    const newRefreshToken = this.createRefreshToken(sessionId);
    const newSecret = newRefreshToken.slice(sessionId.length + 1);

    const remainingIdle = IDLE_TIMEOUT - (now - lastActivity);
    const remainingAbsolute = absoluteExpiry - now;
    const ttl = Math.min(remainingIdle, remainingAbsolute);

    const result = await this.redisOperation(() =>
      this.redis.getClient().eval(
        ROTATE_REFRESH_SCRIPT,
        3,
        sessionKey,
        usedKey,
        `${USER_PREFIX}${userId}`,
        this.hash(secret),
        this.hash(newSecret),
        ttl.toString(),
        sessionId,
        EVENT_CHANNEL,
      ),
    );

    if (Number(result) === 2) {
      throw new UnauthorizedException(
        'Refresh token reuse detected. Session revoked.',
      );
    }

    if (Number(result) !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const accessToken = await this.issueAccessToken(
      user.id,
      sessionId,
      user.role,
    );

    return {
      accessToken,
      refreshToken: newRefreshToken,
      tokenType: 'Bearer',
      expiresIn: ACCESS_TOKEN_TTL,
    };
  }

  async validateAccessSession(
    userId: number,
    sessionId: string,
    updateActivity = true,
  ) {
    const sessionKey = `${SESSION_PREFIX}${sessionId}`;
    const userKey = `${USER_PREFIX}${userId}`;
    const usedKey = `${USED_PREFIX}${sessionId}`;

    const session = await this.redisOperation(() =>
      this.redis.getClient().hgetall(sessionKey),
    );

    const activeSession = await this.redisOperation(() =>
      this.redis.getClient().get(userKey),
    );

    if (
      !session.userId ||
      Number(session.userId) !== userId ||
      activeSession !== sessionId
    ) {
      throw new UnauthorizedException('Session is invalid');
    }

    const now = Math.floor(Date.now() / 1000);
    const lastActivity = Number(session.lastActivityAt);
    const absoluteExpiry = Number(session.absoluteExpiresAt);

    if (
      now - lastActivity >= IDLE_TIMEOUT ||
      now >= absoluteExpiry
    ) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException('Session expired');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        nama: true,
        role: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      await this.revokeSession(sessionId);
      throw new UnauthorizedException('Account is inactive');
    }

    if (updateActivity) {
      const touched = await this.redisOperation(() =>
        this.redis.getClient().eval(
          TOUCH_SESSION_SCRIPT,
          3,
          sessionKey,
          usedKey,
          userKey,
          now.toString(),
          absoluteExpiry.toString(),
          IDLE_TIMEOUT.toString(),
          sessionId,
        ),
      );

      if (Number(touched) !== 1) {
        throw new UnauthorizedException('Session is invalid');
      }
    }

    return {
      user,
      sessionId,
    };
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        nama: true,
        role: true,
        jabatanId: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive');
    }

    return user;
  }

  async logout(refreshToken: string) {
    try {
      const { sessionId, secret } =
        this.parseRefreshToken(refreshToken);

      const sessionKey = `${SESSION_PREFIX}${sessionId}`;
      const session = await this.redisOperation(() =>
        this.redis.getClient().hgetall(sessionKey),
      );

      if (!session.userId) {
        return { message: 'Logout successful' };
      }

      const presentedHash = this.hash(secret);

      if (session.refreshTokenHash !== presentedHash) {
        return { message: 'Logout successful' };
      }

      await this.revokeSession(sessionId);
    } catch (error) {
      if (error instanceof ServiceUnavailableException) {
        throw error;
      }

      if (error instanceof UnauthorizedException) {
        return { message: 'Logout successful' };
      }

      throw error;
    }

    return { message: 'Logout successful' };
  }

  async revokeUserSessions(userId: number) {
    const sessionId = await this.redisOperation(() =>
      this.redis.getClient().get(`${USER_PREFIX}${userId}`),
    );

    if (sessionId) {
      await this.revokeSession(sessionId);
    }
  }

  private async revokeSession(sessionId: string) {
    const sessionKey = `${SESSION_PREFIX}${sessionId}`;
    const usedKey = `${USED_PREFIX}${sessionId}`;

    const session = await this.redisOperation(() =>
      this.redis.getClient().hgetall(sessionKey),
    );

    if (!session.userId) {
      return;
    }

    await this.redisOperation(() =>
      this.redis.getClient().eval(
        REVOKE_SESSION_SCRIPT,
        3,
        sessionKey,
        usedKey,
        `${USER_PREFIX}${session.userId}`,
        sessionId,
        EVENT_CHANNEL,
      ),
    );
  }
}
