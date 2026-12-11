import { budgetPeriod, diffDays, startOfLocalDay, toLocalDate } from '../common/dates.js';
import { dayBudget, monthlyPlan } from './budget.calculator.js';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe('monthlyPlan', () => {
  it('subtracts required expenses and debt payments, not optional ones', () => {
    const plan = monthlyPlan({
      monthlyIncome: 100_000,
      plannedExpenses: [
        { amount: 30_000, isRequired: true },
        { amount: 1_000, isRequired: false },
      ],
      debts: [{ monthlyPayment: 10_000 }],
    });
    expect(plan).toEqual({ requiredExpenses: 30_000, debtPayments: 10_000, freeMoney: 60_000 });
  });
});

describe('dayBudget', () => {
  it('splits free money evenly over the days left', () => {
    const result = dayBudget({ freeMoney: 30_000, spentBeforeToday: 0, spentToday: 400, daysTotal: 30, daysLeft: 30 });
    expect(result.dailyLimit).toBe(1_000);
    expect(result.availableToday).toBe(600);
    expect(result.onTrack).toBe(true);
  });

  it('lowers the limit after overspending and flags it', () => {
    const result = dayBudget({ freeMoney: 30_000, spentBeforeToday: 15_000, spentToday: 0, daysTotal: 30, daysLeft: 20 });
    expect(result.dailyLimit).toBe(750);
    expect(result.onTrack).toBe(false);
  });

  it('predicts tomorrow limit after overspending today', () => {
    // макет «Перерасход»: лимит 2 000, потрачено 2 340, впереди ещё 15 дней
    const result = dayBudget({ freeMoney: 52_000, spentBeforeToday: 20_000, spentToday: 2_340, daysTotal: 30, daysLeft: 16 });
    expect(result.dailyLimit).toBe(2_000);
    expect(result.availableToday).toBe(-340);
    expect(result.periodLeft).toBe(29_660);
    expect(result.tomorrowLimit).toBe(1_977);
  });

  it('has no tomorrow limit on the last day of the period', () => {
    const result = dayBudget({ freeMoney: 30_000, spentBeforeToday: 29_000, spentToday: 0, daysTotal: 30, daysLeft: 1 });
    expect(result.tomorrowLimit).toBeNull();
  });

  it('never returns a negative limit', () => {
    const result = dayBudget({ freeMoney: 1_000, spentBeforeToday: 5_000, spentToday: 100, daysTotal: 30, daysLeft: 10 });
    expect(result.dailyLimit).toBe(0);
    expect(result.availableToday).toBe(-100);
  });
});

describe('budgetPeriod', () => {
  it('runs from this month payday when it has passed', () => {
    const { start, end } = budgetPeriod(day('2026-12-09'), 5);
    expect(start).toEqual(day('2026-12-05'));
    expect(end).toEqual(day('2027-01-05'));
  });

  it('runs from last month payday before this month one', () => {
    const { start, end } = budgetPeriod(day('2026-12-03'), 5);
    expect(start).toEqual(day('2026-11-05'));
    expect(end).toEqual(day('2026-12-05'));
    expect(diffDays(day('2026-12-03'), end)).toBe(2);
  });

  it('clamps payday 31 to short months', () => {
    const { start, end } = budgetPeriod(day('2027-02-10'), 31);
    expect(start).toEqual(day('2027-01-31'));
    expect(end).toEqual(day('2027-02-28'));
  });
});

describe('timezones', () => {
  it('finds the local day and its start in Moscow (UTC+3)', () => {
    const instant = new Date('2026-12-08T22:30:00Z'); // 01:30 9 декабря по Москве
    const today = toLocalDate(instant, 'Europe/Moscow');
    expect(today).toEqual(day('2026-12-09'));
    expect(startOfLocalDay(today, 'Europe/Moscow')).toEqual(new Date('2026-12-08T21:00:00Z'));
  });
});
