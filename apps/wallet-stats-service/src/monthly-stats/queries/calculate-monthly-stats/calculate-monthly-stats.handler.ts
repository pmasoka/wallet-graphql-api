import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { CalculateMonthlyStatsResponse } from '../../../../../../libs/wallet-contracts/src/index.js';
import { calculateMonthlyStats } from '../../monthly-stats.calculator.js';
import { CalculateMonthlyStatsQuery } from './calculate-monthly-stats.query.js';

@QueryHandler(CalculateMonthlyStatsQuery)
export class CalculateMonthlyStatsHandler implements IQueryHandler<CalculateMonthlyStatsQuery> {
  execute(
    query: CalculateMonthlyStatsQuery,
  ): Promise<CalculateMonthlyStatsResponse> {
    return Promise.resolve(calculateMonthlyStats(query.request));
  }
}
