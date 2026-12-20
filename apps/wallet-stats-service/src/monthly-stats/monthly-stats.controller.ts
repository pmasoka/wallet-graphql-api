import { BadRequestException, Controller } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  WALLET_PATTERNS,
  type CalculateMonthlyStatsRequest,
  type CalculateMonthlyStatsResponse,
} from '../../../../libs/wallet-contracts/src/index.js';
import { CalculateMonthlyStatsQuery } from './queries/calculate-monthly-stats/calculate-monthly-stats.query.js';

@Controller()
export class MonthlyStatsController {
  constructor(private readonly queryBus: QueryBus) {}

  @MessagePattern(WALLET_PATTERNS.monthlyStatsCalculate)
  async calculate(
    @Payload() request: CalculateMonthlyStatsRequest,
  ): Promise<CalculateMonthlyStatsResponse> {
    if (
      !request ||
      !Array.isArray(request.accounts) ||
      !Array.isArray(request.transactions)
    ) {
      throw new BadRequestException(
        'A valid monthly statistics request is required.',
      );
    }

    for (const account of request.accounts) {
      if (
        !account ||
        !Number.isSafeInteger(account.id) ||
        account.id <= 0 ||
        typeof account.currency !== 'string' ||
        !/^[A-Z]{3}$/.test(account.currency)
      ) {
        throw new BadRequestException(
          'Each account must have a valid ID and three-letter currency.',
        );
      }
    }

    for (const transaction of request.transactions) {
      if (
        !transaction ||
        !Number.isSafeInteger(transaction.id) ||
        transaction.id <= 0 ||
        !['HELD', 'COMPLETED', 'FAILED'].includes(transaction.status) ||
        (transaction.accountFromId !== null &&
          (!Number.isSafeInteger(transaction.accountFromId) ||
            transaction.accountFromId <= 0)) ||
        (transaction.accountToId !== null &&
          (!Number.isSafeInteger(transaction.accountToId) ||
            transaction.accountToId <= 0)) ||
        (transaction.parentId !== null &&
          (!Number.isSafeInteger(transaction.parentId) ||
            transaction.parentId <= 0)) ||
        typeof transaction.amount !== 'number' ||
        !Number.isFinite(transaction.amount) ||
        transaction.amount <= 0 ||
        typeof transaction.createdAt !== 'string' ||
        !/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(
          transaction.createdAt,
        ) ||
        Number.isNaN(Date.parse(transaction.createdAt))
      ) {
        throw new BadRequestException(
          'Each transaction must contain valid transaction data.',
        );
      }
    }

    return this.queryBus.execute<
      CalculateMonthlyStatsQuery,
      CalculateMonthlyStatsResponse
    >(new CalculateMonthlyStatsQuery(request));
  }
}
