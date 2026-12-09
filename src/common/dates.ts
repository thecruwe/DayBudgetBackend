/**
 * Работа с датами в таймзоне пользователя без сторонних библиотек.
 *
 * «Календарная дата» (LocalDate) — это день в таймзоне пользователя. Для арифметики
 * храним её как Date в полночь UTC: так разница в днях считается без сдвигов на DST.
 */

export type LocalDate = Date; // полночь UTC, обозначает календарный день

const DAY_MS = 24 * 60 * 60 * 1000;

export function isValidTimezone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

function zonedParts(instant: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(instant);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return {
    year: get('year'),
    month: get('month'),
    day: get('day'),
    hour: get('hour'),
    minute: get('minute'),
    second: get('second'),
  };
}

/** Смещение таймзоны относительно UTC в миллисекундах в момент `instant`. */
function offsetMs(instant: Date, timezone: string): number {
  const p = zonedParts(instant, timezone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(instant.getTime() / 1000) * 1000;
}

/** Какой календарный день сейчас у пользователя. */
export function toLocalDate(instant: Date, timezone: string): LocalDate {
  const p = zonedParts(instant, timezone);
  return new Date(Date.UTC(p.year, p.month - 1, p.day));
}

/** Момент (UTC), когда у пользователя начинается календарный день `date`. */
export function startOfLocalDay(date: LocalDate, timezone: string): Date {
  const guess = date.getTime();
  let result = guess - offsetMs(new Date(guess), timezone);
  // второй проход уточняет результат около перехода на летнее/зимнее время
  result = guess - offsetMs(new Date(result), timezone);
  return new Date(result);
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return new Date(date.getTime() + days * DAY_MS);
}

export function diffDays(from: LocalDate, to: LocalDate): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/** День зарплаты в конкретном месяце: 31-е в феврале превращается в 28/29-е. */
function paydayIn(year: number, monthIndex: number, payday: number): LocalDate {
  return new Date(Date.UTC(year, monthIndex, Math.min(payday, daysInMonth(year, monthIndex))));
}

/**
 * Бюджетный период «от зарплаты до зарплаты», в который попадает `today`.
 * start — день последней зарплаты (включительно), end — день следующей (не включительно).
 */
export function budgetPeriod(today: LocalDate, payday: number): { start: LocalDate; end: LocalDate } {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const thisMonth = paydayIn(year, month, payday);

  if (today.getTime() >= thisMonth.getTime()) {
    return { start: thisMonth, end: paydayIn(year, month + 1, payday) };
  }
  return { start: paydayIn(year, month - 1, payday), end: thisMonth };
}
