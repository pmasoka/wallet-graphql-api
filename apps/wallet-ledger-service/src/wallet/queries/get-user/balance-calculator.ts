import type { TransactionStatus } from '../../../../../../libs/wallet-contracts/src/index.js';

interface IncomingTransaction {
  amount: number;
  status: TransactionStatus;
}

interface OutgoingTransaction extends IncomingTransaction {
  children: readonly { status: TransactionStatus }[];
}

export interface AccountBalances {
  balance: number;
  available: number;
}

function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

export function calculateAccountBalances(
  incoming: readonly IncomingTransaction[],
  outgoing: readonly OutgoingTransaction[],
): AccountBalances {
  const completedIncoming = incoming
    .filter((transaction) => transaction.status === 'COMPLETED')
    .reduce((total, transaction) => total + toCents(transaction.amount), 0);

  const completedOutgoing = outgoing
    .filter((transaction) => transaction.status === 'COMPLETED')
    .reduce((total, transaction) => total + toCents(transaction.amount), 0);

  const activeHeldOutgoing = outgoing
    .filter(
      (transaction) =>
        transaction.status === 'HELD' &&
        !transaction.children.some(
          (child) => child.status === 'COMPLETED' || child.status === 'FAILED',
        ),
    )
    .reduce((total, transaction) => total + toCents(transaction.amount), 0);

  const balanceCents = completedIncoming - completedOutgoing;
  const availableCents = balanceCents - activeHeldOutgoing;

  return {
    balance: balanceCents / 100,
    available: availableCents / 100,
  };
}
