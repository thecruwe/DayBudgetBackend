import { Body, Controller, Delete, HttpCode, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import {
  changePasswordSchema,
  deleteAccountSchema,
  updateAccountSchema,
  type ChangePasswordBody,
  type DeleteAccountBody,
  type UpdateAccountBody,
} from './account.schemas.js';
import { AccountService } from './account.service.js';

/** Раздел «Аккаунт» в настройках. Текущего пользователя по-прежнему отдаёт GET /auth/me. */
@Controller('account')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Patch()
  update(@CurrentUser('id') userId: string, @Body({ schema: updateAccountSchema }) body: UpdateAccountBody) {
    return this.account.update(userId, body);
  }

  @Post('password')
  @HttpCode(204)
  changePassword(@CurrentUser('id') userId: string, @Body({ schema: changePasswordSchema }) body: ChangePasswordBody) {
    return this.account.changePassword(userId, body);
  }

  @Delete()
  @HttpCode(204)
  remove(@CurrentUser('id') userId: string, @Body({ schema: deleteAccountSchema }) body: DeleteAccountBody) {
    return this.account.remove(userId, body);
  }
}
