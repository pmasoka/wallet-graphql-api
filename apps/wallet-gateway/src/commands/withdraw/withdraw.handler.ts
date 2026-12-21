import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  WALLET_PATTERNS,
  type WalletMutationResponse,
  type WithdrawRequest,
} from '../../../../../libs/wallet-contracts/src/index.js';
import { LEDGER_SERVICE } from '../../clients/wallet-client.constants.js';
import { throwLedgerError } from '../../clients/ledger-error.js';
import { WithdrawCommand } from './withdraw.command.js';

@CommandHandler(WithdrawCommand)
@Injectable()
export class WithdrawHandler implements ICommandHandler<
  WithdrawCommand,
  WalletMutationResponse
> {
  constructor(
    @Inject(LEDGER_SERVICE)
    private readonly ledgerClient: ClientProxy,
  ) {}

  async execute(command: WithdrawCommand): Promise<WalletMutationResponse> {
    const request: WithdrawRequest = {
      accountId: command.accountId,
      amount: command.amount,
    };

    try {
      return await firstValueFrom(
        this.ledgerClient.send<WalletMutationResponse>(
          WALLET_PATTERNS.withdrawCreate,
          request,
        ),
      );
    } catch (error: unknown) {
      throwLedgerError(error);
    }
  }
}
