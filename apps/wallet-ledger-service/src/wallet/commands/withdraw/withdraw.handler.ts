import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { WalletMutationResponse } from '../../../../../../libs/wallet-contracts/src/index.js';
import { PrismaService } from '../../../../../../src/prisma/prisma.service.js';
import { calculateAccountBalances } from '../../queries/get-user/balance-calculator.js';
import { WithdrawCommand } from './withdraw.command.js';

@CommandHandler(WithdrawCommand)
export class WithdrawHandler implements ICommandHandler<WithdrawCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: WithdrawCommand): Promise<WalletMutationResponse> {
    if (!Number.isSafeInteger(command.accountId) || command.accountId <= 0) {
      throw new BadRequestException('A valid account ID is required.');
    }

    if (
      !Number.isFinite(command.amount) ||
      command.amount <= 0 ||
      Math.abs(command.amount * 100 - Math.round(command.amount * 100)) > 1e-8
    ) {
      throw new BadRequestException(
        'The withdrawal amount must be positive and have at most two decimal places.',
      );
    }

    return this.prisma.$transaction(async (database) => {
      await database.$queryRaw<Array<{ id: number }>>`
        SELECT id
        FROM accounts
        WHERE id = ${command.accountId}
        FOR UPDATE
      `;

      const account = await database.account.findUnique({
        where: { id: command.accountId },
        select: {
          id: true,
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

      if (!account) {
        throw new NotFoundException('The requested account does not exist.');
      }

      const balances = calculateAccountBalances(
        account.incoming,
        account.outgoing,
      );

      const availableCents = Math.round(balances.available * 100);
      const withdrawalCents = Math.round(command.amount * 100);

      if (withdrawalCents > availableCents) {
        throw new BadRequestException('Insufficient available balance.');
      }

      const transaction = await database.transaction.create({
        data: {
          accountFromId: account.id,
          accountToId: null,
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
