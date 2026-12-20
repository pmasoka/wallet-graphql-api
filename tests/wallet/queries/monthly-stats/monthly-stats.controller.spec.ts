jest.mock('@nestjs/common', () => ({
  BadRequestException: class BadRequestException extends Error {},
  Controller: () => (target: unknown) => target,
}));

jest.mock('@nestjs/cqrs', () => ({
  QueryBus: class QueryBus {},
}));

jest.mock('@nestjs/microservices', () => ({
  MessagePattern: () => () => undefined,
  Payload: () => () => undefined,
}));

import { BadRequestException } from '@nestjs/common';
import type { QueryBus } from '@nestjs/cqrs';
import type {
  CalculateMonthlyStatsRequest,
  MonthlyStat,
  WalletTransaction,
} from '../../../../libs/wallet-contracts/src/index.js';
import { MonthlyStatsController } from '../../../../apps/wallet-stats-service/src/monthly-stats/monthly-stats.controller.js';
import { CalculateMonthlyStatsQuery } from '../../../../apps/wallet-stats-service/src/monthly-stats/queries/calculate-monthly-stats/calculate-monthly-stats.query.js';

function createTransaction(
  overrides: Partial<WalletTransaction> = {},
): WalletTransaction {
  return {
    id: 1,
    accountFromId: null,
    accountToId: 101,
    amount: 100,
    status: 'COMPLETED',
    parentId: null,
    createdAt: '2026-01-15T12:00:00.000Z',
    ...overrides,
  };
}

function createRequest(): CalculateMonthlyStatsRequest {
  return {
    accounts: [{ id: 101, currency: 'USD' }],
    transactions: [createTransaction()],
  };
}

function createHarness() {
  const result: MonthlyStat[] = [
    {
      month: '2026-01',
      currency: 'USD',
      income: 100,
      expense: 0,
      count: 1,
    },
  ];

  const queryBus = {
    execute: jest.fn().mockResolvedValue(result),
  };

  return {
    controller: new MonthlyStatsController(queryBus as unknown as QueryBus),
    queryBus,
    result,
  };
}

describe('MonthlyStatsController', () => {
  it('dispatches a valid request through the QueryBus', async () => {
    const { controller, queryBus, result } = createHarness();
    const request = createRequest();

    await expect(controller.calculate(request)).resolves.toEqual(result);

    expect(queryBus.execute).toHaveBeenCalledTimes(1);
    expect(queryBus.execute).toHaveBeenCalledWith(
      new CalculateMonthlyStatsQuery(request),
    );
  });

  it.each([
    ['missing request', null],
    ['missing accounts', { transactions: [] }],
    ['missing transactions', { accounts: [] }],
  ])('rejects %s', async (_description, request) => {
    const { controller, queryBus } = createHarness();

    await expect(controller.calculate(request)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it.each([
    ['zero account ID', { id: 0, currency: 'USD' }],
    ['negative account ID', { id: -1, currency: 'USD' }],
    ['invalid currency', { id: 101, currency: 'US' }],
    ['lowercase currency', { id: 101, currency: 'usd' }],
  ])('rejects an account with %s', async (_description, account) => {
    const { controller, queryBus } = createHarness();
    const request = {
      ...createRequest(),
      accounts: [account],
    };

    await expect(controller.calculate(request)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it.each([
    ['zero transaction ID', { id: 0 }],
    ['invalid status', { status: 'UNKNOWN' }],
    ['negative source account ID', { accountFromId: -1 }],
    ['negative destination account ID', { accountToId: -1 }],
    ['negative parent ID', { parentId: -1 }],
    ['zero amount', { amount: 0 }],
    ['infinite amount', { amount: Infinity }],
    ['invalid date', { createdAt: 'not-a-date' }],
  ])('rejects a transaction with %s', async (_description, overrides) => {
    const { controller, queryBus } = createHarness();
    const request = {
      ...createRequest(),
      transactions: [
        createTransaction(overrides as Partial<WalletTransaction>),
      ],
    };

    await expect(controller.calculate(request)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(queryBus.execute).not.toHaveBeenCalled();
  });
});
