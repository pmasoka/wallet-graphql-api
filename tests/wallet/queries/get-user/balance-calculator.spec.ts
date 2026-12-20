import { calculateAccountBalances } from '../../../../apps/wallet-ledger-service/src/wallet/queries/get-user/balance-calculator.js';

describe('calculateAccountBalances', () => {
  it('adds completed incoming transactions to the balance', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [],
    );

    expect(result).toEqual({ balance: 100, available: 100 });
  });

  it('subtracts completed outgoing transactions', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [{ amount: 30, status: 'COMPLETED', children: [] }],
    );

    expect(result).toEqual({ balance: 70, available: 70 });
  });

  it('reserves held outgoing transactions from available balance only', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [{ amount: 25, status: 'HELD', children: [] }],
    );

    expect(result).toEqual({ balance: 100, available: 75 });
  });

  it('does not reserve a held transaction with a completed child', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [{ amount: 25, status: 'HELD', children: [{ status: 'COMPLETED' }] }],
    );

    expect(result).toEqual({ balance: 100, available: 100 });
  });

  it('counts a completed child transaction without counting its parent hold', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [
        { amount: 25, status: 'HELD', children: [{ status: 'COMPLETED' }] },
        { amount: 20, status: 'COMPLETED', children: [] },
      ],
    );

    expect(result).toEqual({ balance: 80, available: 80 });
  });

  it('releases a hold when its child transaction has failed', () => {
    const result = calculateAccountBalances(
      [{ amount: 100, status: 'COMPLETED' }],
      [{ amount: 25, status: 'HELD', children: [{ status: 'FAILED' }] }],
    );

    expect(result).toEqual({ balance: 100, available: 100 });
  });

  it('ignores failed transactions', () => {
    const result = calculateAccountBalances(
      [{ amount: 50, status: 'FAILED' }],
      [{ amount: 20, status: 'FAILED', children: [] }],
    );

    expect(result).toEqual({ balance: 0, available: 0 });
  });

  it('handles decimal amounts using integer cents', () => {
    const result = calculateAccountBalances(
      [
        { amount: 0.1, status: 'COMPLETED' },
        { amount: 0.2, status: 'COMPLETED' },
      ],
      [],
    );

    expect(result).toEqual({ balance: 0.3, available: 0.3 });
  });
});
