import { z } from 'zod';

export const periodStatsSchema = z.object({
  /** 0 — текущий период, 1 — прошлый (итог после зарплаты), и так далее до двух лет назад. */
  offset: z.coerce.number().int().min(0).max(24).default(0),
});
export type PeriodStatsQuery = z.infer<typeof periodStatsSchema>;
