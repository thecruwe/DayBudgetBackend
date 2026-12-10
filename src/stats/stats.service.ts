import { Injectable } from '@nestjs/common';
import { addDays, budgetPeriod, startOfLocalDay, toLocalDate } from '../common/dates.js';
import { BudgetService } from '../budget/budget.service.js';
import { ExpensesService } from '../expenses/expenses.service.js';
import { periodStats } from './stats.calculator.js';

@Injectable()
export class StatsService {
  constructor(
    private readonly budget: BudgetService,
    private readonly expenses: ExpensesService,
  ) {}

  /**
   * Статистика периода «от зарплаты до зарплаты»: траты и лимит по дням, траты по категориям.
   * Считается по текущим настройкам бюджета: если доход поменяли посреди периода, прошлые лимиты пересчитаются.
   */
  async period(userId: string, offset: number, now = new Date()) {
    const { budget, plan } = await this.budget.planFor(userId);
    const tz = budget.timezone;

    const today = toLocalDate(now, tz);
    let { start, end } = budgetPeriod(today, budget.payday);
    for (let i = 0; i < offset; i++) {
      ({ start, end } = budgetPeriod(addDays(start, -1), budget.payday));
    }
    const lastDay = offset === 0 ? today : addDays(end, -1);

    const rows = await this.expenses.inRange(userId, startOfLocalDay(start, tz), startOfLocalDay(addDays(lastDay, 1), tz));
    const stats = periodStats({
      freeMoney: plan.freeMoney,
      start,
      end,
      lastDay,
      items: rows.map((row) => ({ date: toLocalDate(row.spentAt, tz), amount: row.amount, category: row.category })),
    });

    return { periodStart: start, nextPayday: end, isCurrent: offset === 0, ...stats };
  }
}
