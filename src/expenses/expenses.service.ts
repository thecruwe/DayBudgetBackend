import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateExpenseBody, ListExpensesQuery, UpdateExpenseBody } from './expenses.schemas.js';

export type ExpenseResponse = {
  id: string;
  amount: number;
  category: string | null;
  note: string | null;
  spentAt: Date;
  createdAt: Date;
};

const fields = { id: true, amount: true, category: true, note: true, spentAt: true, createdAt: true } as const;

/** Курсор страницы: время траты + id (траты с одинаковым временем не теряются между страницами). */
function encodeCursor(expense: ExpenseResponse): string {
  return Buffer.from(`${expense.spentAt.toISOString()}|${expense.id}`).toString('base64url');
}

function decodeCursor(cursor: string): { spentAt: Date; id: string } {
  const [iso, id] = Buffer.from(cursor, 'base64url').toString().split('|');
  const spentAt = new Date(iso ?? '');
  if (!id || Number.isNaN(spentAt.getTime())) throw new BadRequestException('Invalid cursor');
  return { spentAt, id };
}

@Injectable()
export class ExpensesService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, body: CreateExpenseBody): Promise<ExpenseResponse> {
    return this.prisma.expense.create({
      data: {
        userId,
        amount: body.amount,
        category: body.category ?? null,
        note: body.note ?? null,
        spentAt: body.spentAt ?? new Date(),
      },
      select: fields,
    });
  }

  /** История трат: новые сверху, постранично по курсору. */
  async list(userId: string, { limit, cursor, from, to, category }: ListExpensesQuery) {
    const where: Prisma.ExpenseWhereInput = {
      userId,
      spentAt: { gte: from, lt: to },
      // пустой список (?category=) — без фильтра
      category: category?.length ? { in: category } : undefined,
    };
    if (cursor) {
      const after = decodeCursor(cursor);
      where.OR = [{ spentAt: { lt: after.spentAt } }, { spentAt: after.spentAt, id: { lt: after.id } }];
    }

    const rows = await this.prisma.expense.findMany({
      where,
      orderBy: [{ spentAt: 'desc' }, { id: 'desc' }],
      take: limit + 1, // лишняя строка говорит, что есть следующая страница
      select: fields,
    });
    const items = rows.slice(0, limit);
    const last = items.at(-1);
    return { items, nextCursor: rows.length > limit && last ? encodeCursor(last) : null };
  }

  async update(userId: string, id: string, body: UpdateExpenseBody): Promise<ExpenseResponse> {
    // userId в WHERE: чужая трата просто «не найдена»
    const { count } = await this.prisma.expense.updateMany({ where: { id, userId }, data: body });
    if (count === 0) throw new NotFoundException('Expense not found');
    return this.prisma.expense.findUniqueOrThrow({ where: { id }, select: fields });
  }

  async remove(userId: string, id: string): Promise<void> {
    const { count } = await this.prisma.expense.deleteMany({ where: { id, userId } });
    if (count === 0) throw new NotFoundException('Expense not found');
  }

  /** Сумма трат за [from, to). */
  async sum(userId: string, from: Date, to: Date): Promise<number> {
    const result = await this.prisma.expense.aggregate({
      where: { userId, spentAt: { gte: from, lt: to } },
      _sum: { amount: true },
    });
    return result._sum.amount ?? 0;
  }

  /** Все траты за [from, to) без постраничности: для статистики периода (за месяц это сотни строк, не больше). */
  inRange(userId: string, from: Date, to: Date) {
    return this.prisma.expense.findMany({
      where: { userId, spentAt: { gte: from, lt: to } },
      select: { amount: true, category: true, spentAt: true },
    });
  }

  recent(userId: string, take: number): Promise<ExpenseResponse[]> {
    return this.prisma.expense.findMany({
      where: { userId },
      orderBy: [{ spentAt: 'desc' }, { id: 'desc' }],
      take,
      select: fields,
    });
  }
}
