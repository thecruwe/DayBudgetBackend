import { ConflictException, Injectable } from '@nestjs/common';
import { isUniqueViolation } from '../prisma/prisma.module.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Пользователь без хэша пароля: только это уходит наружу. */
export type AuthUser = {
  id: string;
  email: string;
  name: string;
};

const publicFields = { id: true, email: true, name: true } as const;

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: { email: string; name: string; passwordHash: string }): Promise<AuthUser> {
    try {
      return await this.prisma.user.create({ data, select: publicFields });
    } catch (error) {
      // вставляем и ловим нарушение уникальности: «сначала проверить, потом вставить» гоняется при параллельных запросах
      if (isUniqueViolation(error)) {
        throw new ConflictException({ message: 'Email is already registered', errorCode: 'email_taken' });
      }
      throw error;
    }
  }

  findById(id: string): Promise<AuthUser | null> {
    return this.prisma.user.findUnique({ where: { id }, select: publicFields });
  }

  async findCredentials(email: string): Promise<{ user: AuthUser; passwordHash: string } | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    if (!row) return null;
    const { passwordHash, id, name } = row;
    return { user: { id, email: row.email, name }, passwordHash };
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }

  async passwordHashOf(id: string): Promise<string | null> {
    const row = await this.prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
    return row?.passwordHash ?? null;
  }

  updateName(id: string, name: string): Promise<AuthUser> {
    return this.prisma.user.update({ where: { id }, data: { name }, select: publicFields });
  }

  /** Удаляет пользователя. Бюджет, расходы, долги и траты удаляются каскадом (onDelete: Cascade в схеме). */
  async delete(id: string): Promise<void> {
    await this.prisma.user.deleteMany({ where: { id } });
  }
}
