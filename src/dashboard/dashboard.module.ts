import { Module } from '@nestjs/common';
import { BudgetModule } from '../budget/budget.module.js';
import { ExpensesModule } from '../expenses/expenses.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({
  imports: [BudgetModule, ExpensesModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
