import { BadRequestException } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Args, Float, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import type {
  UserWalletWithStats,
  WalletMutationResponse,
} from '../../../libs/wallet-contracts/src/index.js';
import { DepositCommand } from './commands/deposit/deposit.command.js';
import { TransferCommand } from './commands/transfer/transfer.command.js';
import { WithdrawCommand } from './commands/withdraw/withdraw.command.js';
import { UserType } from './graphql/types/user.type.js';
import { TransactionType } from './graphql/types/transaction.type.js';
import { GetUserQuery } from './queries/get-user/get-user.query.js';

@Resolver()
export class AppResolver {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @Query(() => String)
  ping(): string {
    return 'pong';
  }

  @Query(() => UserType, { nullable: true })
  async user(
    @Args('name', { type: () => String }) name: string,
  ): Promise<UserWalletWithStats | null> {
    if (typeof name !== 'string' || name.trim().length === 0) {
      throw new BadRequestException('A valid user name is required.');
    }

    return this.queryBus.execute<GetUserQuery, UserWalletWithStats | null>(
      new GetUserQuery(name.trim()),
    );
  }

  @Mutation(() => TransactionType)
  async deposit(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ): Promise<TransactionType> {
    const result = await this.commandBus.execute<
      DepositCommand,
      WalletMutationResponse
    >(new DepositCommand(accountId, amount));

    return result.transaction;
  }

  @Mutation(() => TransactionType)
  async withdraw(
    @Args('accountId', { type: () => Int }) accountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ): Promise<TransactionType> {
    const result = await this.commandBus.execute<
      WithdrawCommand,
      WalletMutationResponse
    >(new WithdrawCommand(accountId, amount));

    return result.transaction;
  }

  @Mutation(() => TransactionType)
  async transfer(
    @Args('fromAccountId', { type: () => Int }) fromAccountId: number,
    @Args('toAccountId', { type: () => Int }) toAccountId: number,
    @Args('amount', { type: () => Float }) amount: number,
  ): Promise<TransactionType> {
    const result = await this.commandBus.execute<
      TransferCommand,
      WalletMutationResponse
    >(new TransferCommand(fromAccountId, toAccountId, amount));

    return result.transaction;
  }
}
