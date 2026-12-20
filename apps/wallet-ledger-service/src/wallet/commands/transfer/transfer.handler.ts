import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { WalletMutationResponse } from '../../../../../../libs/wallet-contracts/src/index.js';
import { PrismaService } from '../../../../../../src/prisma/prisma.service.js';
import { calculateAccountBalances } from '../../queries/get-user/balance-calculator.js';
import { TransferCommand } from './transfer.command.js';

@CommandHandler(TransferCommand)
export class TransferHandler implements ICommandHandler<TransferCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: TransferCommand): Promise<WalletMutationResponse> {
    if (
      !Number.isSafeInteger(command.fromAccountId) ||
      command.fromAccountId <= 0 ||
      !Number.isSafeInteger(command.toAccountId) ||
      command.toAccountId <= 0
    ) {
      throw new BadRequestException(
        'Valid source and destination account IDs are required.',
      );
    }

    if (command.fromAccountId === command.toAccountId) {
      throw new BadRequestException(
        'Source and destination accounts must be different.',
      );
    }

    if (
      !Number.isFinite(command.amount) ||
      command.amount <= 0 ||
      Math.abs(command.amount * 100 - Math.round(command.amount * 100)) > 1e-8
    ) {
      throw new BadRequestException(
        'The transfer amount must be positive and have at most two decimal places.',
      );
    }

    return this.prisma.$transaction(async (database) => {
      const accountIds = [command.fromAccountId, command.toAccountId].sort(
        (a, b) => a - b,
      );

      await database.$queryRaw<Array<{ id: number }>>`
        SELECT id
        FROM accounts
        WHERE id IN (${accountIds[0]}, ${accountIds[1]})
        ORDER BY id
        FOR UPDATE
      `;

      const accounts = await database.account.findMany({
        where: {
          id: {
            in: accountIds,
          },
        },
        select: {
          id: true,
          currency: true,
          incoming: {
            select: {
              amount: true,
              status: true,
            },
          },
          outgoing: {
            select: {
              amount: true,
              status: true,
              children: {
                select: {
                  status: true,
                },
              },
            },
          },
        },
      });

      const sourceAccount = accounts.find(
        (account) => account.id === command.fromAccountId,
      );

      const destinationAccount = accounts.find(
        (account) => account.id === command.toAccountId,
      );

      if (!sourceAccount || !destinationAccount) {
        throw new NotFoundException(
          'One or both requested accounts do not exist.',
        );
      }

      if (
        sourceAccount.currency.trim() !== destinationAccount.currency.trim()
      ) {
        throw new BadRequestException(
          'Transfers between different currencies are not supported.',
        );
      }

      const balances = calculateAccountBalances(
        sourceAccount.incoming,
        sourceAccount.outgoing,
      );

      const availableCents = Math.round(balances.available * 100);
      const transferCents = Math.round(command.amount * 100);

      if (transferCents > availableCents) {
        throw new BadRequestException('Insufficient available balance.');
      }

      const transaction = await database.transaction.create({
        data: {
          accountFromId: sourceAccount.id,
          accountToId: destinationAccount.id,
          amount: command.amount,
          status: 'COMPLETED',
          parentId: null,
          createdAt: new Date(),
        },
      });

      return {
        transaction: {
          id: transaction.id,
          accountFromId: transaction.accountFromId,
          accountToId: transaction.accountToId,
          amount: transaction.amount,
          status: transaction.status,
          parentId: transaction.parentId,
          createdAt: transaction.createdAt.toISOString(),
        },
      };
    });
  }
}
