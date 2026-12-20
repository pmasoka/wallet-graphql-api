import type { IQuery } from '@nestjs/cqrs';
import type { CalculateMonthlyStatsRequest } from '../../../../../../libs/wallet-contracts/src/index.js';

export class CalculateMonthlyStatsQuery implements IQuery {
  constructor(public readonly request: CalculateMonthlyStatsRequest) {}
}
