import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type {
  GetUserResponse,
  TransactionStatus,
  UserWallet,
  WalletTransaction,
} from '../../../../../../libs/wallet-contracts/src/index.js';
import { PrismaService } from '../../../../../../src/prisma/prisma.service.js';
import { GetUserQuery } from './get-user.query.js';
import { calculateAccountBalances } from './balance-calculator.js';

@QueryHandler(GetUserQuery)
export class GetUserHandler implements IQueryHandler<GetUserQuery> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetUserQuery): Promise<GetUserResponse> {
    const user = await this.prisma.user.findFirst({
      where: { name: query.name },
      include: {
        accounts: {
          include: {
            outgoing: {
              include: { children: true },
              orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            },
            incoming: {
              include: { children: true },
              orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            },
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    const toWalletTransaction = (transaction: {
      id: number;
      accountFromId: number | null;
      accountToId: number | null;
      amount: number;
      status: TransactionStatus;
      parentId: number | null;
      createdAt: Date;
    }): WalletTransaction => ({
      id: transaction.id,
      accountFromId: transaction.accountFromId,
      accountToId: transaction.accountToId,
      amount: transaction.amount,
      status: transaction.status,
      parentId: transaction.parentId,
      createdAt: transaction.createdAt.toISOString(),
    });

    const accounts = user.accounts.map((account) => {
      const balances = calculateAccountBalances(
        account.incoming,
        account.outgoing,
      );

      const accountTransactions = [...account.outgoing, ...account.incoming]
        .sort(
          (a, b) =>
            a.createdAt.getTime() - b.createdAt.getTime() || a.id - b.id,
        )
        .map(toWalletTransaction);

      return {
        id: account.id,
        currency: account.currency.trim(),
        balance: balances.balance,
        available: balances.available,
        transactions: accountTransactions,
      };
    });

    const uniqueTransactions = new Map<number, WalletTransaction>();

    for (const account of accounts) {
      for (const transaction of account.transactions) {
        uniqueTransactions.set(transaction.id, transaction);
      }
    }

    const transactions = [...uniqueTransactions.values()].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() ||
        a.id - b.id,
    );

    const wallet: UserWallet = {
      id: user.id,
      name: user.name,
      accounts,
      transactions,
    };

    return wallet;
  }
}
