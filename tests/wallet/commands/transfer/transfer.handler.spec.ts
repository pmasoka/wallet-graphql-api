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
import type { PrismaService } from '../../../../src/prisma/prisma.service.js';
import { TransferCommand } from '../../../../apps/wallet-ledger-service/src/wallet/commands/transfer/transfer.command.js';
import { TransferHandler } from '../../../../apps/wallet-ledger-service/src/wallet/commands/transfer/transfer.handler.js';

const createdAt = new Date('2026-12-20T10:00:00.000Z');

function createAccount(id: number, currency = 'USD', balance = 100) {
  return {
    id,
    currency,
    incoming: [{ amount: balance, status: 'COMPLETED' as const }],
    outgoing: [] as {
      amount: number;
      status: 'COMPLETED' | 'HELD' | 'FAILED';
      children: { status: 'COMPLETED' | 'HELD' | 'FAILED' }[];
    }[],
  };
}

function createHarness(accounts = [createAccount(7), createAccount(9)]) {
  const database = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    account: {
      findMany: jest.fn().mockResolvedValue(accounts),
    },
    transaction: {
      create: jest.fn().mockResolvedValue({
        id: 301,
        accountFromId: 7,
        accountToId: 9,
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
    handler: new TransferHandler(prisma),
    transactionMock,
    database,
  };
}

describe('TransferHandler', () => {
  it.each([
    [0, 9],
    [-1, 9],
    [1.5, 9],
    [7, 0],
    [7, -1],
    [7, 2.5],
  ])(
    'rejects invalid account IDs: %s -> %s',
    async (fromAccountId, toAccountId) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new TransferCommand(fromAccountId, toAccountId, 50)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it('rejects transfers between the same account', async () => {
    const { handler, transactionMock } = createHarness();

    await expect(
      handler.execute(new TransferCommand(7, 7, 50)),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(transactionMock).not.toHaveBeenCalled();
  });

  it.each([0, -10, 1.234, NaN, Infinity])(
    'rejects an invalid transfer amount: %s',
    async (amount) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new TransferCommand(7, 9, amount)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it('rejects a transfer when the source account does not exist', async () => {
    const { handler, database } = createHarness([createAccount(9)]);

    await expect(
      handler.execute(new TransferCommand(7, 9, 50)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('rejects a transfer when the destination account does not exist', async () => {
    const { handler, database } = createHarness([createAccount(7)]);

    await expect(
      handler.execute(new TransferCommand(7, 9, 50)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('rejects transfers between different currencies', async () => {
    const { handler, database } = createHarness([
      createAccount(7, 'USD'),
      createAccount(9, 'EUR'),
    ]);

    await expect(
      handler.execute(new TransferCommand(7, 9, 50)),
    ).rejects.toThrow(
      'Transfers between different currencies are not supported.',
    );

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('rejects transfers greater than the available balance', async () => {
    const source = createAccount(7);
    source.outgoing.push({
      amount: 70,
      status: 'HELD',
      children: [],
    });

    const { handler, database } = createHarness([source, createAccount(9)]);

    await expect(
      handler.execute(new TransferCommand(7, 9, 40)),
    ).rejects.toThrow('Insufficient available balance.');

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('locks both accounts and creates a completed transfer', async () => {
    const { handler, database } = createHarness();

    const result = await handler.execute(new TransferCommand(7, 9, 50));

    expect(database.$queryRaw).toHaveBeenCalledTimes(1);

    expect(database.account.findMany).toHaveBeenCalledWith({
      where: {
        id: {
          in: [7, 9],
        },
      },
      select: {
        id: true,
        currency: true,
        incoming: {
          select: {
            amount: true,
            status: true,
          },
        },
        outgoing: {
          select: {
            amount: true,
            status: true,
            children: {
              select: {
                status: true,
              },
            },
          },
        },
      },
    });

    expect(database.transaction.create).toHaveBeenCalledWith({
      data: {
        accountFromId: 7,
        accountToId: 9,
        amount: 50,
        status: 'COMPLETED',
        parentId: null,
        createdAt: expect.any(Date) as Date,
      },
    });

    expect(result).toEqual({
      transaction: {
        id: 301,
        accountFromId: 7,
        accountToId: 9,
        amount: 50,
        status: 'COMPLETED',
        parentId: null,
        createdAt: createdAt.toISOString(),
      },
    });
  });
});
