import { ForbiddenException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersRepository, type AuthUser } from '../users/users.repository.js';
import type { ChangePasswordBody, DeleteAccountBody, UpdateAccountBody } from './account.schemas.js';

@Injectable()
export class AccountService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  update(userId: string, body: UpdateAccountBody): Promise<AuthUser> {
    return this.users.updateName(userId, body.name);
  }

  async changePassword(userId: string, body: ChangePasswordBody): Promise<void> {
    await this.confirmPassword(userId, body.currentPassword);
    await this.users.updatePasswordHash(userId, await this.passwordHasher.hash(body.newPassword));
  }

  /** Удаляет аккаунт и все данные пользователя. Его токен сразу перестаёт работать: JwtAuth не найдёт пользователя. */
  async remove(userId: string, body: DeleteAccountBody): Promise<void> {
    await this.confirmPassword(userId, body.password);
    await this.users.delete(userId);
  }

  /**
   * Опасные действия подтверждаются паролем: украденного токена для них мало.
   * Неверный пароль — 403, а не 401: на 401 фронт выходит из аккаунта, а здесь человек просто опечатался.
   */
  private async confirmPassword(userId: string, password: string): Promise<void> {
    const hash = await this.users.passwordHashOf(userId);
    const valid = await this.passwordHasher.verify(password, hash ?? undefined);
    if (!valid) {
      throw new ForbiddenException({ message: 'Wrong password', errorCode: 'wrong_password' });
    }
  }
}
