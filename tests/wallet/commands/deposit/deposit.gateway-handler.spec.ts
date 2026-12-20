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
import { DepositHandler } from '../../../../apps/wallet-gateway/src/commands/deposit/deposit.handler.js';
import { DepositCommand } from '../../../../apps/wallet-gateway/src/commands/deposit/deposit.command.js';

describe('DepositHandler (gateway)', () => {
  it('forwards the deposit request to the ledger and returns its response', async () => {
    const response = {
      transaction: {
        id: 501,
        accountFromId: null,
        accountToId: 101,
        amount: 50.25,
        status: 'COMPLETED' as const,
        parentId: null,
        createdAt: '2026-12-20T10:00:00.000Z',
      },
    };

    const ledgerClient = {
      send: jest.fn().mockReturnValue(of(response)),
    };

    const handler = new DepositHandler(ledgerClient as unknown as ClientProxy);

    const result = await handler.execute(new DepositCommand(101, 50.25));

    expect(ledgerClient.send).toHaveBeenCalledWith(
      WALLET_PATTERNS.depositCreate,
      { accountId: 101, amount: 50.25 },
    );
    expect(result).toEqual(response);
  });
});
