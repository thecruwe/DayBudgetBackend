/**
 * Статистика бюджетного периода. Чистые функции, как и budget.calculator: без базы и HTTP.
 */
import { addDays, diffDays, type LocalDate } from '../common/dates.js';

export type SpentItem = {
  /** Календарный день траты в таймзоне пользователя. */
  date: LocalDate;
  amount: number;
  category: string | null;
};

export type PeriodStatsInput = {
  /** Свободные деньги на период (periodBudget). */
  freeMoney: number;
  /** День прошлой зарплаты, включительно. */
  start: LocalDate;
  /** День следующей зарплаты, не включительно. */
  end: LocalDate;
  /** Последний день, который показываем: сегодня для текущего периода, end − 1 для прошедшего. */
  lastDay: LocalDate;
  items: SpentItem[];
};

export function periodStats({ freeMoney, start, end, lastDay, items }: PeriodStatsInput) {
  const daysTotal = diffDays(start, end);
  const daysShown = diffDays(start, lastDay) + 1;

  const byDay = Array.from({ length: daysShown }, () => 0);
  const byCategory = new Map<string | null, { amount: number; count: number }>();
  for (const item of items) {
    const index = diffDays(start, item.date);
    if (index < 0 || index >= daysShown) continue;
    byDay[index] = (byDay[index] ?? 0) + item.amount;
    const group = byCategory.get(item.category) ?? { amount: 0, count: 0 };
    group.amount += item.amount;
    group.count += 1;
    byCategory.set(item.category, group);
  }

  // Лимит каждого дня — по той же формуле, что и на дашборде: (свободные − потрачено до дня) / дней до зарплаты
  let spentBefore = 0;
  const days = byDay.map((spent, index) => {
    const limit = Math.max(0, Math.floor((freeMoney - spentBefore) / (daysTotal - index)));
    spentBefore += spent;
    return { date: addDays(start, index), spent, limit };
  });

  const spent = spentBefore;
  const categories = [...byCategory.entries()]
    .map(([category, group]) => ({
      category,
      amount: group.amount,
      count: group.count,
      /** Доля от всех трат периода, в процентах с одним знаком. */
      share: spent > 0 ? Math.round((group.amount / spent) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    daysTotal,
    daysPassed: daysShown,
    periodBudget: freeMoney,
    spent,
    /** Осталось (для прошедшего периода — сэкономлено). Отрицательное — перерасход за период. */
    left: freeMoney - spent,
    /** План к последнему показанному дню: равномерная доля свободных денег. */
    plannedByNow: Math.round((freeMoney * daysShown) / daysTotal),
    /** Средняя трата в день за показанные дни. */
    averagePerDay: daysShown > 0 ? Math.round(spent / daysShown) : 0,
    days,
    categories,
  };
}
