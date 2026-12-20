jest.mock('@nestjs/common', () => ({
  BadRequestException: class BadRequestException extends Error {},
}));

jest.mock('@nestjs/cqrs', () => ({
  QueryBus: class QueryBus {},
  CommandBus: class CommandBus {},
}));

jest.mock('@nestjs/graphql', () => ({
  Args: () => () => undefined,
  Float: class Float {},
  Int: class Int {},
  Mutation: () => () => undefined,
  Query: () => () => undefined,
  Resolver: () => (target: unknown) => target,
  Field: () => () => undefined,
  ObjectType: () => (target: unknown) => target,
}));

import { BadRequestException } from '@nestjs/common';
import { AppResolver } from '../../../apps/wallet-gateway/src/app.resolver.js';
import { DepositCommand } from '../../../apps/wallet-gateway/src/commands/deposit/deposit.command.js';
import { WithdrawCommand } from '../../../apps/wallet-gateway/src/commands/withdraw/withdraw.command.js';
import { TransferCommand } from '../../../apps/wallet-gateway/src/commands/transfer/transfer.command.js';
import { GetUserQuery } from '../../../apps/wallet-gateway/src/queries/get-user/get-user.query.js';

describe('AppResolver', () => {
  const transaction = {
    id: 501,
    accountFromId: 101,
    accountToId: null,
    amount: 25,
    status: 'COMPLETED',
    parentId: null,
    createdAt: '2026-12-20T10:00:00.000Z',
  };

  function createHarness() {
    const queryBus = {
      execute: jest.fn(),
    };

    const commandBus = {
      execute: jest.fn().mockResolvedValue({ transaction }),
    };

    const resolver = new AppResolver(queryBus as never, commandBus as never);

    return { resolver, queryBus, commandBus };
  }

  it('returns pong from the ping query', () => {
    const { resolver } = createHarness();

    expect(resolver.ping()).toBe('pong');
  });

  it('trims the user name and dispatches GetUserQuery', async () => {
    const user = {
      id: 1,
      name: 'Alice',
      accounts: [],
      transactions: [],
      monthlyStats: [],
    };
    const { resolver, queryBus } = createHarness();
    queryBus.execute.mockResolvedValue(user);

    const result = await resolver.user('  Alice  ');

    expect(queryBus.execute).toHaveBeenCalledWith(new GetUserQuery('Alice'));
    expect(result).toEqual(user);
  });

  it('returns null when the user does not exist', async () => {
    const { resolver, queryBus } = createHarness();
    queryBus.execute.mockResolvedValue(null);

    const result = await resolver.user('Unknown');

    expect(result).toBeNull();
    expect(queryBus.execute).toHaveBeenCalledWith(new GetUserQuery('Unknown'));
  });

  it.each(['', '   '])('rejects an empty user name: "%s"', async (name) => {
    const { resolver, queryBus } = createHarness();

    await expect(resolver.user(name)).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it('dispatches a deposit command and returns its transaction', async () => {
    const { resolver, commandBus } = createHarness();

    const result = await resolver.deposit(101, 50.25);

    expect(commandBus.execute).toHaveBeenCalledWith(
      new DepositCommand(101, 50.25),
    );
    expect(result).toEqual(transaction);
  });

  it('dispatches a withdrawal command and returns its transaction', async () => {
    const { resolver, commandBus } = createHarness();

    const result = await resolver.withdraw(101, 25);

    expect(commandBus.execute).toHaveBeenCalledWith(
      new WithdrawCommand(101, 25),
    );
    expect(result).toEqual(transaction);
  });

  it('dispatches a transfer command and returns its transaction', async () => {
    const { resolver, commandBus } = createHarness();

    const result = await resolver.transfer(101, 102, 75.5);

    expect(commandBus.execute).toHaveBeenCalledWith(
      new TransferCommand(101, 102, 75.5),
    );
    expect(result).toEqual(transaction);
  });
});
