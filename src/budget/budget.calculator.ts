/**
 * Формула «Шкалы дня». Чистые функции без базы и HTTP: их легко тестировать и менять.
 *
 * 1. Свободные деньги на период = доход − обязательные расходы − платежи по долгам.
 *    Необязательные расходы (например, подписки, если снята галочка) не вычитаются:
 *    они и есть повседневные траты, которые покрывает дневной лимит.
 * 2. Лимит на сегодня = (свободные − потрачено в периоде до сегодня) / дней до зарплаты (вкл. сегодня).
 *    Перерасход вчера уменьшает лимит на оставшиеся дни, экономия — увеличивает.
 */

export type PlanInput = {
  monthlyIncome: number;
  plannedExpenses: { amount: number; isRequired: boolean }[];
  debts: { monthlyPayment: number }[];
};

export function monthlyPlan({ monthlyIncome, plannedExpenses, debts }: PlanInput) {
  const requiredExpenses = plannedExpenses
    .filter((expense) => expense.isRequired)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const debtPayments = debts.reduce((sum, debt) => sum + debt.monthlyPayment, 0);

  return {
    requiredExpenses,
    debtPayments,
    /** Можно потратить за период на повседневное. Может быть отрицательным. */
    freeMoney: monthlyIncome - requiredExpenses - debtPayments,
  };
}

export type DayInput = {
  freeMoney: number;
  spentBeforeToday: number;
  spentToday: number;
  /** Дней в периоде всего (от зарплаты до зарплаты). */
  daysTotal: number;
  /** Дней до зарплаты, включая сегодня (≥ 1). */
  daysLeft: number;
};

export function dayBudget({ freeMoney, spentBeforeToday, spentToday, daysTotal, daysLeft }: DayInput) {
  const left = Math.max(1, daysLeft);
  const dailyLimit = Math.max(0, Math.floor((freeMoney - spentBeforeToday) / left));
  const spentInPeriod = spentBeforeToday + spentToday;
  const daysPassedInclToday = daysTotal - left + 1;
  // «В пределах плана»: потрачено не больше, чем положено к концу сегодняшнего дня
  const plannedByToday = daysTotal > 0 ? (freeMoney * daysPassedInclToday) / daysTotal : freeMoney;
  const periodLeft = freeMoney - spentInPeriod;

  return {
    dailyLimit,
    spentToday,
    /** Сколько ещё можно потратить сегодня. Отрицательное — перерасход. */
    availableToday: dailyLimit - spentToday,
    spentInPeriod,
    onTrack: spentInPeriod <= plannedByToday,
    /** Сколько свободных денег осталось до зарплаты с учётом сегодняшних трат. Может быть отрицательным. */
    periodLeft,
    /**
     * Лимит на завтра, если сегодня больше ничего не тратить: остаток периода делится на оставшиеся дни.
     * null, если завтра зарплата и начнётся новый период.
     */
    tomorrowLimit: left > 1 ? Math.max(0, Math.floor(periodLeft / (left - 1))) : null,
  };
}
