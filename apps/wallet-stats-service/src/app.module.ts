import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CalculateMonthlyStatsHandler } from './monthly-stats/queries/calculate-monthly-stats/calculate-monthly-stats.handler.js';
import { MonthlyStatsController } from './monthly-stats/monthly-stats.controller.js';

@Module({
  imports: [CqrsModule],
  controllers: [MonthlyStatsController],
  providers: [CalculateMonthlyStatsHandler],
})
export class AppModule {}
