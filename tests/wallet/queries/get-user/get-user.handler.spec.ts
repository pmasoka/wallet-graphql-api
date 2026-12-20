jest.mock('@nestjs/common', () => ({
  Inject: () => () => undefined,
  Injectable: () => (target: unknown) => target,
}));

jest.mock('@nestjs/cqrs', () => ({
  QueryHandler: () => (target: unknown) => target,
}));

import type { ClientProxy } from '@nestjs/microservices';
import { of, throwError } from 'rxjs';
import {
  WALLET_PATTERNS,
  type UserWallet,
} from '../../../../libs/wallet-contracts/src/index.js';
import { GetUserHandler } from '../../../../apps/wallet-gateway/src/queries/get-user/get-user.handler.js';
import { GetUserQuery } from '../../../../apps/wallet-gateway/src/queries/get-user/get-user.query.js';

describe('GetUserHandler', () => {
  const transaction = {
    id: 501,
    accountFromId: null,
    accountToId: 101,
    amount: 100,
    status: 'COMPLETED' as const,
    parentId: null,
    createdAt: '2026-12-20T10:00:00.000Z',
  };

  const user: UserWallet = {
    id: 1,
    name: 'Alice',
    accounts: [
      {
        id: 101,
        currency: 'USD',
        balance: 100,
        available: 100,
        transactions: [transaction],
      },
    ],
    transactions: [transaction],
  };

  const monthlyStats = [
    {
      month: '2026-12',
      currency: 'USD',
      income: 100,
      expense: 0,
      count: 1,
    },
  ];

  function createHarness(ledgerResponse: UserWallet | null = user) {
    const ledgerClient = {
      send: jest.fn().mockReturnValue(of(ledgerResponse)),
    };

    const statsClient = {
      send: jest.fn().mockReturnValue(of(monthlyStats)),
    };

    const handler = new GetUserHandler(
      ledgerClient as unknown as ClientProxy,
      statsClient as unknown as ClientProxy,
    );

    return { handler, ledgerClient, statsClient };
  }

  it('requests the user wallet from the ledger service', async () => {
    const { handler, ledgerClient } = createHarness();

    await handler.execute(new GetUserQuery('Alice'));

    expect(ledgerClient.send).toHaveBeenCalledWith(WALLET_PATTERNS.userGet, {
      name: 'Alice',
    });
  });

  it('requests monthly statistics and combines them with the wallet', async () => {
    const { handler, ledgerClient, statsClient } = createHarness();

    const result = await handler.execute(new GetUserQuery('Alice'));

    expect(statsClient.send).toHaveBeenCalledWith(
      WALLET_PATTERNS.monthlyStatsCalculate,
      {
        accounts: [{ id: 101, currency: 'USD' }],
        transactions: user.transactions,
      },
    );

    expect(result).toEqual({
      ...user,
      monthlyStats,
    });

    expect(ledgerClient.send).toHaveBeenCalledTimes(1);
    expect(statsClient.send).toHaveBeenCalledTimes(1);
  });

  it('returns null without requesting statistics when the user does not exist', async () => {
    const { handler, statsClient } = createHarness(null);

    const result = await handler.execute(new GetUserQuery('Unknown'));

    expect(result).toBeNull();
    expect(statsClient.send).not.toHaveBeenCalled();
  });

  it('propagates an error from the ledger service', async () => {
    const ledgerClient = {
      send: jest
        .fn()
        .mockReturnValue(
          throwError(() => new Error('Ledger service unavailable')),
        ),
    };

    const statsClient = {
      send: jest.fn(),
    };

    const handler = new GetUserHandler(
      ledgerClient as unknown as ClientProxy,
      statsClient as unknown as ClientProxy,
    );

    await expect(handler.execute(new GetUserQuery('Alice'))).rejects.toThrow(
      'Ledger service unavailable',
    );

    expect(statsClient.send).not.toHaveBeenCalled();
  });
});
