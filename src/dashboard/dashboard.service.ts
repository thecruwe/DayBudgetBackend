import { Injectable } from '@nestjs/common';
import { addDays, budgetPeriod, diffDays, startOfLocalDay, toLocalDate } from '../common/dates.js';
import { dayBudget } from '../budget/budget.calculator.js';
import { BudgetService } from '../budget/budget.service.js';
import { ExpensesService } from '../expenses/expenses.service.js';

@Injectable()
export class DashboardService {
  constructor(
    private readonly budget: BudgetService,
    private readonly expenses: ExpensesService,
  ) {}

  /** Всё для «Шкалы дня» одним запросом. 404 budget_not_found — пользователь ещё не прошёл онбординг. */
  async today(userId: string, now = new Date()) {
    const { budget, plan } = await this.budget.planFor(userId);
    const tz = budget.timezone;

    const today = toLocalDate(now, tz);
    const { start, end } = budgetPeriod(today, budget.payday);
    const periodStart = startOfLocalDay(start, tz);
    const todayStart = startOfLocalDay(today, tz);
    const tomorrowStart = startOfLocalDay(addDays(today, 1), tz);

    const [spentBeforeToday, spentToday, recentExpenses] = await Promise.all([
      this.expenses.sum(userId, periodStart, todayStart),
      this.expenses.sum(userId, todayStart, tomorrowStart),
      this.expenses.recent(userId, 5),
    ]);

    const daysLeft = diffDays(today, end);
    const day = dayBudget({
      freeMoney: plan.freeMoney,
      spentBeforeToday,
      spentToday,
      daysTotal: diffDays(start, end),
      daysLeft,
    });

    return {
      ...day,
      /** Свободные деньги на период от зарплаты до зарплаты. */
      periodBudget: plan.freeMoney,
      monthlyIncome: budget.income.income,
      requiredExpenses: plan.requiredExpenses,
      debtPayments: plan.debtPayments,
      daysUntilPayday: daysLeft,
      nextPayday: end,
      periodStart: start,
      recentExpenses,
    };
  }
}
