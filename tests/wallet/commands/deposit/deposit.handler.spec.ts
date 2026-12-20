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
import { DepositCommand } from '../../../../apps/wallet-ledger-service/src/wallet/commands/deposit/deposit.command.js';
import { DepositHandler } from '../../../../apps/wallet-ledger-service/src/wallet/commands/deposit/deposit.handler.js';

function createHarness(accountExists = true) {
  const createdAt = new Date('2026-12-20T10:00:00.000Z');

  const database = {
    $queryRaw: jest.fn().mockResolvedValue([]),
    account: {
      findUnique: jest.fn().mockResolvedValue(accountExists ? { id: 7 } : null),
    },
    transaction: {
      create: jest.fn().mockResolvedValue({
        id: 101,
        accountFromId: null,
        accountToId: 7,
        amount: 50.25,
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
    handler: new DepositHandler(prisma),
    transactionMock,
    database,
    createdAt,
  };
}

describe('DepositHandler', () => {
  it.each([0, -1, 1.5, NaN])(
    'rejects an invalid account ID: %s',
    async (accountId) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new DepositCommand(accountId, 50)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it.each([0, -10, 1.234, NaN, Infinity])(
    'rejects an invalid deposit amount: %s',
    async (amount) => {
      const { handler, transactionMock } = createHarness();

      await expect(
        handler.execute(new DepositCommand(7, amount)),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(transactionMock).not.toHaveBeenCalled();
    },
  );

  it('rejects a deposit when the account does not exist', async () => {
    const { handler, database } = createHarness(false);

    await expect(
      handler.execute(new DepositCommand(999, 50)),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(database.transaction.create).not.toHaveBeenCalled();
  });

  it('locks the account and creates a completed deposit', async () => {
    const { handler, database, createdAt } = createHarness();

    const result = await handler.execute(new DepositCommand(7, 50.25));

    expect(database.$queryRaw).toHaveBeenCalledTimes(1);
    expect(database.account.findUnique).toHaveBeenCalledWith({
      where: { id: 7 },
      select: { id: true },
    });
    expect(database.transaction.create).toHaveBeenCalledTimes(1);

    expect(result).toEqual({
      transaction: {
        id: 101,
        accountFromId: null,
        accountToId: 7,
        amount: 50.25,
        status: 'COMPLETED',
        parentId: null,
        createdAt: createdAt.toISOString(),
      },
    });
  });
});
