import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import {
  WALLET_PATTERNS,
  type TransferRequest,
  type WalletMutationResponse,
} from '../../../../../libs/wallet-contracts/src/index.js';
import { LEDGER_SERVICE } from '../../clients/wallet-client.constants.js';
import { throwLedgerError } from '../../clients/ledger-error.js';
import { TransferCommand } from './transfer.command.js';

@CommandHandler(TransferCommand)
@Injectable()
export class TransferHandler implements ICommandHandler<
  TransferCommand,
  WalletMutationResponse
> {
  constructor(
    @Inject(LEDGER_SERVICE)
    private readonly ledgerClient: ClientProxy,
  ) {}

  async execute(command: TransferCommand): Promise<WalletMutationResponse> {
    const request: TransferRequest = {
      fromAccountId: command.fromAccountId,
      toAccountId: command.toAccountId,
      amount: command.amount,
    };

    try {
      return await firstValueFrom(
        this.ledgerClient.send<WalletMutationResponse>(
          WALLET_PATTERNS.transferCreate,
          request,
        ),
      );
    } catch (error: unknown) {
      throwLedgerError(error);
    }
  }
}
