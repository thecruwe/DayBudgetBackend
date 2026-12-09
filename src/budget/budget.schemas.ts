import { z } from 'zod';
import { isValidTimezone } from '../common/dates.js';

/**
 * Форма повторяет formData онбординга на фронте (useOnboardingForm.ts),
 * плюс payday и timezone, которых в онбординге пока нет.
 */
const money = z.number().int().min(0).max(1_000_000_000);

export const presetCategories = ['housing', 'utilities', 'groceries', 'transport', 'communication', 'subscriptions'] as const;

export const budgetSchema = z.object({
  goals: z.array(z.enum(['accumulate', 'payOffDebts', 'whereMoneyGoes'])).max(10).default([]),
  income: z.object({
    income: money,
    isRaiseExpected: z.boolean().default(false),
    whichMonth: z.string().trim().max(50).default(''),
    newIncome: money.nullable().default(null),
  }),
  trackMode: z.enum(['know', 'observe']).default('know'),
  presetExpenses: z
    .array(z.object({ category: z.enum(presetCategories), amount: money, isRequired: z.boolean() }))
    .max(presetCategories.length)
    .default([]),
  customExpenses: z
    .array(z.object({ label: z.string().trim().max(100).default(''), value: money.nullable().transform((v) => v ?? 0) }))
    .max(50)
    .default([]),
  debts: z
    .array(
      z.object({
        name: z.string().trim().max(100).default(''),
        total: money.nullable().transform((v) => v ?? 0),
        monthlyPayment: money.nullable().transform((v) => v ?? 0),
      }),
    )
    .max(50)
    .default([]),
  leftover: money.nullable().default(null),
  payday: z.number().int().min(1).max(31).default(1),
  timezone: z.string().refine(isValidTimezone, 'Unknown timezone').default('Europe/Moscow'),
});

export type BudgetBody = z.infer<typeof budgetSchema>;
