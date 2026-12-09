import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { UsersRepository, type AuthUser } from '../users/users.repository.js';
import type { LoginBody, RegisterBody } from './auth.schemas.js';

export type AuthResponse = {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: RegisterBody): Promise<AuthResponse> {
    const user = await this.users.create({ name, email, passwordHash: await this.passwordHasher.hash(password) });
    return this.issue(user);
  }

  async login({ email, password }: LoginBody): Promise<AuthResponse> {
    const found = await this.users.findCredentials(email);
    // verify() проверяет «пустой» хэш, если пользователя нет: по времени ответа нельзя узнать, какие email зарегистрированы
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found) {
      throw new UnauthorizedException({ message: 'Invalid email or password', errorCode: 'invalid_credentials' });
    }
    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
    }
    return this.issue(found.user);
  }

  private async issue(user: AuthUser): Promise<AuthResponse> {
    const { accessToken, expiresIn } = await this.tokens.issue(user.id, { method: 'password' });
    return { accessToken, expiresIn, user };
  }
}
