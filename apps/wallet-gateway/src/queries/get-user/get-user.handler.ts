import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  WALLET_PATTERNS,
  type CalculateMonthlyStatsRequest,
  type CalculateMonthlyStatsResponse,
  type GetUserRequest,
  type GetUserResponse,
  type UserWalletWithStats,
} from '../../../../../libs/wallet-contracts/src/index.js';
import {
  LEDGER_SERVICE,
  STATS_SERVICE,
} from '../../clients/wallet-client.constants.js';
import { GetUserQuery } from './get-user.query.js';

@QueryHandler(GetUserQuery)
@Injectable()
export class GetUserHandler implements IQueryHandler<
  GetUserQuery,
  UserWalletWithStats | null
> {
  constructor(
    @Inject(LEDGER_SERVICE)
    private readonly ledgerClient: ClientProxy,
    @Inject(STATS_SERVICE)
    private readonly statsClient: ClientProxy,
  ) {}

  async execute(query: GetUserQuery): Promise<UserWalletWithStats | null> {
    const request: GetUserRequest = { name: query.name };

    const user = await firstValueFrom(
      this.ledgerClient.send<GetUserResponse>(WALLET_PATTERNS.userGet, request),
    );

    if (!user) {
      return null;
    }

    const statsRequest: CalculateMonthlyStatsRequest = {
      accounts: user.accounts.map((account) => ({
        id: account.id,
        currency: account.currency,
      })),
      transactions: user.transactions,
    };

    const monthlyStats = await firstValueFrom(
      this.statsClient.send<CalculateMonthlyStatsResponse>(
        WALLET_PATTERNS.monthlyStatsCalculate,
        statsRequest,
      ),
    );

    return {
      ...user,
      monthlyStats,
    };
  }
}
