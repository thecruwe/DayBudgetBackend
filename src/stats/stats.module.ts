import { Module } from '@nestjs/common';
import { BudgetModule } from '../budget/budget.module.js';
import { ExpensesModule } from '../expenses/expenses.module.js';
import { StatsController } from './stats.controller.js';
import { StatsService } from './stats.service.js';

@Module({
  imports: [BudgetModule, ExpensesModule],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
