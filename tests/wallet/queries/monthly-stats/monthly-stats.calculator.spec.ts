import { calculateMonthlyStats } from '../../../../apps/wallet-stats-service/src/monthly-stats/monthly-stats.calculator.js';
import type {
  CalculateMonthlyStatsRequest,
  WalletTransaction,
} from '../../../../libs/wallet-contracts/src/index.js';

function createTransaction(
  overrides: Partial<WalletTransaction>,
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

function createRequest(
  transactions: WalletTransaction[],
): CalculateMonthlyStatsRequest {
  return {
    accounts: [
      { id: 101, currency: 'USD' },
      { id: 102, currency: 'USD' },
      { id: 103, currency: 'EUR' },
    ],
    transactions,
  };
}

describe('calculateMonthlyStats', () => {
  it('classifies external incoming and outgoing transactions', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({
          id: 1,
          accountFromId: null,
          accountToId: 101,
          amount: 250,
        }),
        createTransaction({
          id: 2,
          accountFromId: 101,
          accountToId: null,
          amount: 75.5,
        }),
      ]),
    );

    expect(result).toEqual([
      {
        month: '2026-01',
        currency: 'USD',
        income: 250,
        expense: 75.5,
        count: 2,
      },
    ]);
  });

  it('excludes transfers between the same user accounts', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({
          id: 1,
          accountFromId: 101,
          accountToId: 102,
          amount: 500,
        }),
      ]),
    );

    expect(result).toEqual([]);
  });

  it('ignores held and failed transactions', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({ id: 1, status: 'HELD' }),
        createTransaction({ id: 2, status: 'FAILED' }),
      ]),
    );

    expect(result).toEqual([]);
  });

  it('groups statistics by currency without combining currencies', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({
          id: 1,
          accountToId: 101,
          amount: 100,
        }),
        createTransaction({
          id: 2,
          accountToId: 103,
          amount: 200,
        }),
      ]),
    );

    expect(result).toEqual([
      {
        month: '2026-01',
        currency: 'EUR',
        income: 200,
        expense: 0,
        count: 1,
      },
      {
        month: '2026-01',
        currency: 'USD',
        income: 100,
        expense: 0,
        count: 1,
      },
    ]);
  });

  it('uses UTC when determining the transaction month', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({
          id: 1,
          createdAt: '2026-01-31T23:30:00-05:00',
          amount: 10,
        }),
        createTransaction({
          id: 2,
          accountFromId: 101,
          accountToId: null,
          createdAt: '2026-03-01T01:00:00+03:00',
          amount: 20,
        }),
      ]),
    );

    expect(result).toEqual([
      {
        month: '2026-02',
        currency: 'USD',
        income: 10,
        expense: 20,
        count: 2,
      },
    ]);
  });

  it('counts completed refunds as income in the month received', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({
          id: 1,
          accountFromId: 900,
          accountToId: 101,
          amount: 25.75,
          parentId: 10,
          createdAt: '2026-02-10T12:00:00.000Z',
        }),
      ]),
    );

    expect(result).toEqual([
      {
        month: '2026-02',
        currency: 'USD',
        income: 25.75,
        expense: 0,
        count: 1,
      },
    ]);
  });

  it('rounds amounts to cents before calculating totals', () => {
    const result = calculateMonthlyStats(
      createRequest([
        createTransaction({ id: 1, amount: 10.1 }),
        createTransaction({ id: 2, amount: 20.2 }),
      ]),
    );

    expect(result[0]?.income).toBe(30.3);
  });

  it('returns an empty list when there are no qualifying transactions', () => {
    expect(calculateMonthlyStats(createRequest([]))).toEqual([]);
  });
});
