jest.mock('@nestjs/common', () => ({
  Inject: () => () => undefined,
  Injectable: () => (target: unknown) => target,
}));

jest.mock('@nestjs/cqrs', () => ({
  CommandHandler: () => (target: unknown) => target,
}));

import type { ClientProxy } from '@nestjs/microservices';
import { of } from 'rxjs';
import { WALLET_PATTERNS } from '../../../../libs/wallet-contracts/src/index.js';
import { TransferHandler } from '../../../../apps/wallet-gateway/src/commands/transfer/transfer.handler.js';
import { TransferCommand } from '../../../../apps/wallet-gateway/src/commands/transfer/transfer.command.js';

describe('TransferHandler (gateway)', () => {
  it('forwards the transfer request to the ledger and returns its response', async () => {
    const response = {
      transaction: {
        id: 503,
        accountFromId: 101,
        accountToId: 102,
        amount: 75.5,
        status: 'COMPLETED' as const,
        parentId: null,
        createdAt: '2026-12-20T12:00:00.000Z',
      },
    };

    const ledgerClient = {
      send: jest.fn().mockReturnValue(of(response)),
    };

    const handler = new TransferHandler(ledgerClient as unknown as ClientProxy);

    const result = await handler.execute(new TransferCommand(101, 102, 75.5));

    expect(ledgerClient.send).toHaveBeenCalledWith(
      WALLET_PATTERNS.transferCreate,
      { fromAccountId: 101, toAccountId: 102, amount: 75.5 },
    );
    expect(result).toEqual(response);
  });
});
