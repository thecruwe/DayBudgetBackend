import { Module } from '@nestjs/common';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { AccountModule } from './account/account.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BudgetModule } from './budget/budget.module.js';
import { DashboardModule } from './dashboard/dashboard.module.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { HealthController } from './health.controller.js';
import { StatsModule } from './stats/stats.module.js';

@Module({
  imports: [
    // Глобальный guard: любой маршрут без @Public() требует Authorization: Bearer <token>
    AuthenticationModule.forRoot({
      accessToken: {
        key: process.env.JWT_SECRET ?? '',
        ttl: (process.env.JWT_TTL as Duration | undefined) ?? '30d',
      },
      // Для MVP без refresh-токенов: токен живёт JWT_TTL, потом нужно войти заново
      refreshToken: false,
    }),
    AuthModule,
    BudgetModule,
    ExpensesModule,
    DashboardModule,
    StatsModule,
    AccountModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
