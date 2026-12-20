jest.mock('@nestjs/common', () => {
  class BadRequestException extends Error {}
  class NotFoundException extends Error {}

  return {
    BadRequestException,
    NotFoundException,
  };
});

jest.mock('@nestjs/cqrs', () => ({
  CommandHandler: () => (target: unknown) => target,
}));

jest.mock('../../../../src/prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

import { BadRequestException, NotFoundException } from '@nestjs/common';
import { WithdrawHandler } from '../../../../apps/wallet-ledger-service/src/wallet/commands/withdraw/withdraw.handler.js';
import { WithdrawCommand } from '../../../../apps/wallet-ledger-service/src/wallet/commands/withdraw/withdraw.command.js';
import { PrismaService } from '../../../../src/prisma/prisma.service.js';

const createdAt = new Date('2026-12-20T10:00:00.000Z');

function createHarness(
  account: {
    id: number;
    incoming: { amount: number; status: 'COMPLETED' | 'HELD' | 'FAILED' }[];
    outgoing: {
      amount: number;
      status: 'COMPLETED' | 'HELD' | 'FAILED';
      children: { status: 'COMPLETED' | 'HELD' | 'FAILED' }[];
    }[];
  } | null = {
    id: 7,
    incoming: [{ amount: 100, status: 'COMPLETED' }],
    outgoing: [],
  },
) {
  const database = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    account: {
      findUnique: jest.fn().mockResolvedValue(account),
    },
    transaction: {
      create: jest.fn().mockResolvedValue({
        id: 201,
        accountFromId: 7,
        accountToId: null,
        amount: 50,
        status: 'COMPLETED',
        parentId: null,
        createdAt,
      }),
    },
  };

  const transactionMock = jest.fn(
    async (callback: (tx: typeof database) => Promise<unknown>) =>
      callback(database),
  );

  const prisma = {
    $transaction: transactionMock,
  } as unknown as PrismaService;

  return {
    handler: new WithdrawHandler(prisma),
    transactionMock,
    database,
  };
}

describe('WithdrawHandler', () => {
  it.each([0, -1, 1.5, NaN])(
    'rejects an invalid account ID: %s',
    async (accountId) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new WithdrawCommand(accountId, 50)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it.each([0, -10, 1.234, NaN, Infinity])(
    'rejects an invalid withdrawal amount: %s',
    async (amount) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new WithdrawCommand(7, amount)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it('rejects a withdrawal when the account does not exist', async () => {
    const { handler, database } = createHarness(null);

    await expect(
      handler.execute(new WithdrawCommand(999, 50)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('creates a completed withdrawal when sufficient funds are available', async () => {
    const { handler, database } = createHarness();

    const result = await handler.execute(new WithdrawCommand(7, 50));

    expect(database.$queryRaw).toHaveBeenCalledTimes(1);

    expect(database.transaction.create).toHaveBeenCalledTimes(1);

    expect(database.transaction.create).toHaveBeenCalledWith({
      data: {
        accountFromId: 7,
        accountToId: null,
        amount: 50,
        status: 'COMPLETED',
        parentId: null,
        createdAt: expect.any(Date) as Date,
      },
    });

    expect(result).toEqual({
      transaction: {
        id: 201,
        accountFromId: 7,
        accountToId: null,
        amount: 50,
        status: 'COMPLETED',
        parentId: null,
        createdAt: createdAt.toISOString(),
      },
    });
  });

  it('rejects a withdrawal greater than the available balance', async () => {
    const { handler, database } = createHarness();

    await expect(
      handler.execute(new WithdrawCommand(7, 100.01)),
    ).rejects.toThrow('Insufficient available balance.');

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('reserves held outgoing transactions when checking available balance', async () => {
    const { handler, database } = createHarness({
      id: 7,
      incoming: [{ amount: 100, status: 'COMPLETED' }],
      outgoing: [
        {
          amount: 70,
          status: 'HELD',
          children: [],
        },
      ],
    });

    await expect(handler.execute(new WithdrawCommand(7, 40))).rejects.toThrow(
      'Insufficient available balance.',
    );

    expect(database.transaction.create).not.toHaveBeenCalled();
  });
});
