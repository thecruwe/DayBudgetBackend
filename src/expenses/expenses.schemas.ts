import { z } from 'zod';

const amount = z.number().int().min(1).max(100_000_000);
const category = z.string().trim().min(1).max(50);
const note = z.string().trim().max(200);

export const createExpenseSchema = z.object({
  amount,
  category: category.optional(),
  note: note.optional(),
  /** Когда потрачено. По умолчанию — сейчас (вечером можно вносить траты за день задним числом). */
  spentAt: z.coerce.date().optional(),
});
export type CreateExpenseBody = z.infer<typeof createExpenseSchema>;

export const updateExpenseSchema = z
  .object({
    amount,
    category: category.nullable(),
    note: note.nullable(),
    spentAt: z.coerce.date(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
export type UpdateExpenseBody = z.infer<typeof updateExpenseSchema>;

export const listExpensesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  /** nextCursor из предыдущей страницы. */
  cursor: z.string().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  /** Фильтр по категориям через запятую: ?category=groceries,cafe */
  category: z
    .string()
    .max(500)
    .transform((value) => [...new Set(value.split(',').map((c) => c.trim()).filter(Boolean))])
    .pipe(z.array(category).max(20))
    .optional(),
});
export type ListExpensesQuery = z.infer<typeof listExpensesSchema>;

export const expenseIdSchema = z.uuid();
