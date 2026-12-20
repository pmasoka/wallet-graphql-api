import { BadRequestException, Controller } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  WALLET_PATTERNS,
  type DepositRequest,
  type GetUserRequest,
  type GetUserResponse,
  type WalletMutationResponse,
  type TransferRequest,
  type WithdrawRequest,
} from '../../../../libs/wallet-contracts/src/index.js';
import { DepositCommand } from './commands/deposit/deposit.command.js';
import { WithdrawCommand } from './commands/withdraw/withdraw.command.js';
import { TransferCommand } from './commands/transfer/transfer.command.js';
import { GetUserQuery } from './queries/get-user/get-user.query.js';

@Controller()
export class WalletController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly commandBus: CommandBus,
  ) {}

  @MessagePattern(WALLET_PATTERNS.userGet)
  async getUser(@Payload() request: GetUserRequest): Promise<GetUserResponse> {
    if (typeof request?.name !== 'string' || request.name.trim().length === 0) {
      throw new BadRequestException('A valid user name is required.');
    }

    return this.queryBus.execute<GetUserQuery, GetUserResponse>(
      new GetUserQuery(request.name),
    );
  }

  @MessagePattern(WALLET_PATTERNS.depositCreate)
  async deposit(
    @Payload() request: DepositRequest,
  ): Promise<WalletMutationResponse> {
    if (
      !request ||
      typeof request.accountId !== 'number' ||
      typeof request.amount !== 'number'
    ) {
      throw new BadRequestException('A valid deposit request is required.');
    }

    return this.commandBus.execute<DepositCommand, WalletMutationResponse>(
      new DepositCommand(request.accountId, request.amount),
    );
  }
  @MessagePattern(WALLET_PATTERNS.withdrawCreate)
  async withdraw(
    @Payload() request: WithdrawRequest,
  ): Promise<WalletMutationResponse> {
    if (
      !request ||
      typeof request.accountId !== 'number' ||
      typeof request.amount !== 'number'
    ) {
      throw new BadRequestException('A valid withdrawal request is required.');
    }

    return this.commandBus.execute<WithdrawCommand, WalletMutationResponse>(
      new WithdrawCommand(request.accountId, request.amount),
    );
  }

  @MessagePattern(WALLET_PATTERNS.transferCreate)
  async transfer(
    @Payload() request: TransferRequest,
  ): Promise<WalletMutationResponse> {
    if (
      !request ||
      typeof request.fromAccountId !== 'number' ||
      typeof request.toAccountId !== 'number' ||
      typeof request.amount !== 'number'
    ) {
      throw new BadRequestException('A valid transfer request is required.');
    }

    return this.commandBus.execute<TransferCommand, WalletMutationResponse>(
      new TransferCommand(
        request.fromAccountId,
        request.toAccountId,
        request.amount,
      ),
    );
  }
}
