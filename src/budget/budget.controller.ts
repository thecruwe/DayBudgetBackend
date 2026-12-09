import { Body, Controller, Get, HttpCode, Post, Put } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { budgetSchema, type BudgetBody } from './budget.schemas.js';
import { BudgetService } from './budget.service.js';

@Controller('budget')
export class BudgetController {
  constructor(private readonly budget: BudgetService) {}

  @Get()
  get(@CurrentUser('id') userId: string) {
    return this.budget.get(userId);
  }

  /** Онбординг («Готово») и сохранение настроек. */
  @Put()
  save(@CurrentUser('id') userId: string, @Body({ schema: budgetSchema }) body: BudgetBody) {
    return this.budget.save(userId, body);
  }

  /** Расчёт лимита по черновику, без сохранения. Публичный: онбординг сейчас доступен без входа. */
  @Public()
  @Post('estimate')
  @HttpCode(200)
  estimate(@Body({ schema: budgetSchema }) body: BudgetBody) {
    return this.budget.estimate(body);
  }
}

