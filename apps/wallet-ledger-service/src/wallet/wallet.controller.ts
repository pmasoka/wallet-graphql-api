import {
  BadRequestException,
  Controller,
  HttpException,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  MessagePattern,
  Payload,
  RpcException,
} from '@nestjs/microservices';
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

  /**
   * Converts HTTP exceptions into RPC exceptions so that
   * meaningful errors can cross the TCP microservice boundary.
   */
  private async executeAsRpc<T>(
    operation: () => Promise<T>,
  ): Promise<T> {
    try {
      return await operation();
    } catch (error: unknown) {
      if (error instanceof HttpException) {
        const response = error.getResponse();

        const rawMessage =
          typeof response === 'string'
            ? response
            : typeof response === 'object' &&
                response !== null &&
                'message' in response
              ? response.message
              : error.message;

        const message = Array.isArray(rawMessage)
          ? rawMessage.join('; ')
          : typeof rawMessage === 'string'
            ? rawMessage
            : error.message;

        throw new RpcException({
          statusCode: error.getStatus(),
          message,
        });
      }

      // Unexpected errors are not disguised as client errors.
      throw error;
    }
  }

  @MessagePattern(WALLET_PATTERNS.userGet)
  async getUser(
    @Payload() request: GetUserRequest,
  ): Promise<GetUserResponse> {
    return this.executeAsRpc(async () => {
      if (
        typeof request?.name !== 'string' ||
        request.name.trim().length === 0
      ) {
        throw new BadRequestException('A valid user name is required.');
      }

      return this.queryBus.execute<GetUserQuery, GetUserResponse>(
        new GetUserQuery(request.name),
      );
    });
  }

  @MessagePattern(WALLET_PATTERNS.depositCreate)
  async deposit(
    @Payload() request: DepositRequest,
  ): Promise<WalletMutationResponse> {
    return this.executeAsRpc(async () => {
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
    });
  }

  @MessagePattern(WALLET_PATTERNS.withdrawCreate)
  async withdraw(
    @Payload() request: WithdrawRequest,
  ): Promise<WalletMutationResponse> {
    return this.executeAsRpc(async () => {
      if (
        !request ||
        typeof request.accountId !== 'number' ||
        typeof request.amount !== 'number'
      ) {
        throw new BadRequestException(
          'A valid withdrawal request is required.',
        );
      }

      return this.commandBus.execute<
        WithdrawCommand,
        WalletMutationResponse
      >(new WithdrawCommand(request.accountId, request.amount));
    });
  }

  @MessagePattern(WALLET_PATTERNS.transferCreate)
  async transfer(
    @Payload() request: TransferRequest,
  ): Promise<WalletMutationResponse> {
    return this.executeAsRpc(async () => {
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
    });
  }
}
