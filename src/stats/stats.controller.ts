import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { periodStatsSchema, type PeriodStatsQuery } from './stats.schemas.js';
import { StatsService } from './stats.service.js';

@Controller('stats')
export class StatsController {
  constructor(private readonly stats: StatsService) {}

  /** Графики дашборда, «Куда уходят деньги» и итог прошлого периода (?offset=1). */
  @Get('period')
  period(@CurrentUser('id') userId: string, @Query({ schema: periodStatsSchema }) query: PeriodStatsQuery) {
    return this.stats.period(userId, query.offset);
  }
}
