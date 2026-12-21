import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  WALLET_PATTERNS,
  type DepositRequest,
  type WalletMutationResponse,
} from '../../../../../libs/wallet-contracts/src/index.js';
import { LEDGER_SERVICE } from '../../clients/wallet-client.constants.js';
import { throwLedgerError } from '../../clients/ledger-error.js';
import { DepositCommand } from './deposit.command.js';

@CommandHandler(DepositCommand)
@Injectable()
export class DepositHandler implements ICommandHandler<
  DepositCommand,
  WalletMutationResponse
> {
  constructor(
    @Inject(LEDGER_SERVICE)
    private readonly ledgerClient: ClientProxy,
  ) {}

  async execute(command: DepositCommand): Promise<WalletMutationResponse> {
    const request: DepositRequest = {
      accountId: command.accountId,
      amount: command.amount,
    };

    try {
      return await firstValueFrom(
        this.ledgerClient.send<WalletMutationResponse>(
          WALLET_PATTERNS.depositCreate,
          request,
        ),
      );
    } catch (error: unknown) {
      throwLedgerError(error);
    }
  }
}
