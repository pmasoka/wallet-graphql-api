import type {
  CalculateMonthlyStatsRequest,
  MonthlyStat,
} from '../../../../libs/wallet-contracts/src/index.js';

interface MonthlyStatsAccumulator {
  month: string;
  currency: string;
  incomeCents: number;
  expenseCents: number;
  count: number;
}

function toCents(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100);
}

function getUtcMonth(dateValue: string): string | null {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');

  return `${year}-${month}`;
}

export function calculateMonthlyStats(
  request: CalculateMonthlyStatsRequest,
): MonthlyStat[] {
  const accountCurrencies = new Map<number, string>(
    request.accounts.map((account) => [account.id, account.currency]),
  );

  const stats = new Map<string, MonthlyStatsAccumulator>();

  for (const transaction of request.transactions) {
    if (transaction.status !== 'COMPLETED') {
      continue;
    }

    const fromIsOwned =
      transaction.accountFromId !== null &&
      accountCurrencies.has(transaction.accountFromId);

    const toIsOwned =
      transaction.accountToId !== null &&
      accountCurrencies.has(transaction.accountToId);

    // Transfers between the user's own accounts are not income or expense.
    if (fromIsOwned && toIsOwned) {
      continue;
    }

    const isIncome = toIsOwned && !fromIsOwned;
    const isExpense = fromIsOwned && !toIsOwned;

    if (!isIncome && !isExpense) {
      continue;
    }

    const accountId = isIncome
      ? transaction.accountToId
      : transaction.accountFromId;

    if (accountId === null) {
      continue;
    }

    const currency = accountCurrencies.get(accountId);

    if (!currency) {
      continue;
    }

    const month = getUtcMonth(transaction.createdAt);

    if (!month || !Number.isFinite(transaction.amount)) {
      continue;
    }

    const amountCents = toCents(transaction.amount);

    if (amountCents <= 0) {
      continue;
    }

    const key = `${month}:${currency}`;

    let accumulator = stats.get(key);

    if (!accumulator) {
      accumulator = {
        month,
        currency,
        incomeCents: 0,
        expenseCents: 0,
        count: 0,
      };

      stats.set(key, accumulator);
    }

    if (isIncome) {
      accumulator.incomeCents += amountCents;
    } else {
      accumulator.expenseCents += amountCents;
    }

    accumulator.count += 1;
  }

  return Array.from(stats.values())
    .sort(
      (first, second) =>
        first.month.localeCompare(second.month) ||
        first.currency.localeCompare(second.currency),
    )
    .map((stat) => ({
      month: stat.month,
      currency: stat.currency,
      income: stat.incomeCents / 100,
      expense: stat.expenseCents / 100,
      count: stat.count,
    }));
}
