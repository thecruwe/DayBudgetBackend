import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email()).pipe(z.string().max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email,
  password: z.string().min(8).max(200),
});
export type RegisterBody = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email,
  // при входе не проверяем правила сложности: пароль мог быть задан по старым правилам
  password: z.string().min(1).max(200),
});
export type LoginBody = z.infer<typeof loginSchema>;
