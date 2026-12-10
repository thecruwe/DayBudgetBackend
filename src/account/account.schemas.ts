import { z } from 'zod';

export const updateAccountSchema = z.object({
  name: z.string().trim().min(1).max(100),
});
export type UpdateAccountBody = z.infer<typeof updateAccountSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(200),
  // те же правила, что при регистрации
  newPassword: z.string().min(8).max(200),
});
export type ChangePasswordBody = z.infer<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(200),
});
export type DeleteAccountBody = z.infer<typeof deleteAccountSchema>;
