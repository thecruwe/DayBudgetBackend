import { HttpException, HttpStatus, Injectable, type ExecutionContext } from '@nestjs/common';
import {
  minutes,
  ThrottlerGuard,
  type ThrottlerLimitDetail,
  type ThrottlerModuleOptions,
} from '@nestjs/throttler';

type AuthRequest = { ip?: string; body?: { email?: unknown } };

/**
 * Лимиты на вход и регистрацию: защита от перебора паролей.
 *
 * - ip: с одного адреса не больше 10 попыток в минуту;
 * - email: на один email не больше 10 попыток за 15 минут, с любых адресов.
 *   Это закрывает перебор пароля одного аккаунта через много IP.
 */
export const authThrottlerOptions: ThrottlerModuleOptions = {
  throttlers: [
    { name: 'ip', ttl: minutes(1), limit: 10 },
    {
      name: 'email',
      ttl: minutes(15),
      limit: 10,
      getTracker: (req: AuthRequest) => {
        const email = req.body?.email;
        return typeof email === 'string' && email.trim() ? `email:${email.trim().toLowerCase()}` : `ip:${req.ip}`;
      },
    },
  ],
};

/** Тот же ThrottlerGuard, но ответ 429 в формате остальных ошибок API (message + errorCode). */
@Injectable()
export class AuthThrottlerGuard extends ThrottlerGuard {
  protected override throwThrottlingException(
    _context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    throw new HttpException(
      {
        message: 'Too many attempts, try again later',
        errorCode: 'too_many_requests',
        retryAfter: detail.timeToBlockExpire,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}
