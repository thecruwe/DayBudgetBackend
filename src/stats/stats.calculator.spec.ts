import { periodStats } from './stats.calculator.js';

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

describe('periodStats', () => {
  const base = { freeMoney: 3_000, start: day('2026-12-01'), end: day('2026-12-04') };

  it('sums spending by day and replays the daily limit', () => {
    const stats = periodStats({
      ...base,
      lastDay: day('2026-12-02'),
      items: [
        { date: day('2026-12-01'), amount: 1_500, category: 'cafe' },
        { date: day('2026-12-02'), amount: 200, category: 'groceries' },
        { date: day('2026-12-02'), amount: 300, category: 'cafe' },
      ],
    });

    expect(stats.days).toEqual([
      { date: day('2026-12-01'), spent: 1_500, limit: 1_000 },
      // (3 000 − 1 500) / 2 оставшихся дня
      { date: day('2026-12-02'), spent: 500, limit: 750 },
    ]);
    expect(stats.spent).toBe(2_000);
    expect(stats.left).toBe(1_000);
    expect(stats.daysPassed).toBe(2);
    expect(stats.plannedByNow).toBe(2_000);
    expect(stats.averagePerDay).toBe(1_000);
  });

  it('groups categories by amount with shares', () => {
    const stats = periodStats({
      ...base,
      lastDay: day('2026-12-03'),
      items: [
        { date: day('2026-12-01'), amount: 100, category: null },
        { date: day('2026-12-02'), amount: 300, category: 'cafe' },
      ],
    });
    expect(stats.categories).toEqual([
      { category: 'cafe', amount: 300, count: 1, share: 75 },
      { category: null, amount: 100, count: 1, share: 25 },
    ]);
  });

  it('ignores items outside the shown days', () => {
    const stats = periodStats({
      ...base,
      lastDay: day('2026-12-01'),
      items: [{ date: day('2026-12-02'), amount: 999, category: null }],
    });
    expect(stats.spent).toBe(0);
    expect(stats.categories).toEqual([]);
  });
});
