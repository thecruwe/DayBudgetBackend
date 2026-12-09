import { Injectable, NotFoundException } from '@nestjs/common';
import { budgetPeriod, diffDays, toLocalDate } from '../common/dates.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { dayBudget, monthlyPlan } from './budget.calculator.js';
import type { BudgetBody } from './budget.schemas.js';

/** Бюджет в той же форме, что принимает PUT /budget (и что хранит фронт). */
export type BudgetResponse = BudgetBody & { updatedAt: Date };

@Injectable()
export class BudgetService {
  constructor(private readonly prisma: PrismaService) {}

  async get(userId: string): Promise<BudgetResponse> {
    const profile = await this.prisma.budgetProfile.findUnique({
      where: { userId },
      include: {
        user: {
          select: {
            plannedExpenses: { orderBy: { position: 'asc' } },
            debts: { orderBy: { position: 'asc' } },
          },
        },
      },
    });
    if (!profile) {
      throw new NotFoundException({ message: 'Budget is not set up yet', errorCode: 'budget_not_found' });
    }
    const { plannedExpenses, debts } = profile.user;

    return {
      goals: profile.goals as BudgetBody['goals'],
      income: {
        income: profile.monthlyIncome,
        isRaiseExpected: profile.raiseExpected,
        whichMonth: profile.raiseMonth ?? '',
        newIncome: profile.newIncome,
      },
      trackMode: profile.trackMode,
      presetExpenses: plannedExpenses
        .filter((e) => e.kind === 'preset')
        .map((e) => ({
          category: e.category as BudgetBody['presetExpenses'][number]['category'],
          amount: e.amount,
          isRequired: e.isRequired,
        })),
      customExpenses: plannedExpenses
        .filter((e) => e.kind === 'custom')
        .map((e) => ({ label: e.label ?? '', value: e.amount })),
      debts: debts.map((d) => ({ name: d.name, total: d.total, monthlyPayment: d.monthlyPayment })),
      leftover: profile.leftover,
      payday: profile.payday,
      timezone: profile.timezone,
      updatedAt: profile.updatedAt,
    };
  }

  /** Сохраняет бюджет целиком (онбординг и экран настроек): списки расходов и долгов заменяются. */
  async save(userId: string, body: BudgetBody): Promise<BudgetResponse> {
    const profile = {
      goals: body.goals,
      monthlyIncome: body.income.income,
      raiseExpected: body.income.isRaiseExpected,
      raiseMonth: body.income.isRaiseExpected ? body.income.whichMonth || null : null,
      newIncome: body.income.isRaiseExpected ? body.income.newIncome : null,
      trackMode: body.trackMode,
      leftover: body.leftover,
      payday: body.payday,
      timezone: body.timezone,
    };

    await this.prisma.$transaction([
      this.prisma.budgetProfile.upsert({
        where: { userId },
        create: { userId, ...profile },
        update: profile,
      }),
      this.prisma.plannedExpense.deleteMany({ where: { userId } }),
      this.prisma.plannedExpense.createMany({
        data: [
          ...body.presetExpenses.map((e, position) => ({
            userId,
            position,
            kind: 'preset' as const,
            category: e.category,
            amount: e.amount,
            isRequired: e.isRequired,
          })),
          // свои расходы пользователь добавляет как обязательные ежемесячные платежи
          ...body.customExpenses
            .filter((e) => e.label || e.value)
            .map((e, position) => ({
              userId,
              position,
              kind: 'custom' as const,
              label: e.label,
              amount: e.value,
              isRequired: true,
            })),
        ],
      }),
      this.prisma.debt.deleteMany({ where: { userId } }),
      this.prisma.debt.createMany({
        data: body.debts
          .filter((d) => d.name || d.total || d.monthlyPayment)
          .map((d, position) => ({ userId, position, name: d.name, total: d.total, monthlyPayment: d.monthlyPayment })),
      }),
    ]);

    return this.get(userId);
  }

  /** Предварительный расчёт для онбординга (баннер «Предварительный лимит на день»): ничего не сохраняет. */
  estimate(body: BudgetBody, now = new Date()) {
    const today = toLocalDate(now, body.timezone);
    const { start, end } = budgetPeriod(today, body.payday);
    const plan = monthlyPlan({
      monthlyIncome: body.income.income,
      plannedExpenses: [
        ...body.presetExpenses,
        ...body.customExpenses.map((e) => ({ amount: e.value, isRequired: true })),
      ],
      debts: body.debts,
    });
    const day = dayBudget({
      freeMoney: plan.freeMoney,
      spentBeforeToday: 0,
      spentToday: 0,
      daysTotal: diffDays(start, end),
      daysLeft: diffDays(today, end),
    });
    return { ...plan, dailyLimit: day.dailyLimit, nextPayday: end, lastPayday: start, daysInPeriod: diffDays(start, end) };
  }

  /** Для дашборда: план на месяц из сохранённого профиля. */
  async planFor(userId: string) {
    const budget = await this.get(userId);
    const plan = this.estimate(budget);
    return { budget, plan };
  }
}

