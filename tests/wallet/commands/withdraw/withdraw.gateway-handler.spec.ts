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
import { WithdrawHandler } from '../../../../apps/wallet-gateway/src/commands/withdraw/withdraw.handler.js';
import { WithdrawCommand } from '../../../../apps/wallet-gateway/src/commands/withdraw/withdraw.command.js';

describe('WithdrawHandler (gateway)', () => {
  it('forwards the withdrawal request to the ledger and returns its response', async () => {
    const response = {
      transaction: {
        id: 502,
        accountFromId: 101,
        accountToId: null,
        amount: 25,
        status: 'COMPLETED' as const,
        parentId: null,
        createdAt: '2026-12-20T11:00:00.000Z',
      },
    };

    const ledgerClient = {
      send: jest.fn().mockReturnValue(of(response)),
    };

    const handler = new WithdrawHandler(ledgerClient as unknown as ClientProxy);

    const result = await handler.execute(new WithdrawCommand(101, 25));

    expect(ledgerClient.send).toHaveBeenCalledWith(
      WALLET_PATTERNS.withdrawCreate,
      { accountId: 101, amount: 25 },
    );
    expect(result).toEqual(response);
  });
});
