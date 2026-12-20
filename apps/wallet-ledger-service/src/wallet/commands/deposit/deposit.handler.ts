import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { WalletMutationResponse } from '../../../../../../libs/wallet-contracts/src/index.js';
import { PrismaService } from '../../../../../../src/prisma/prisma.service.js';
import { DepositCommand } from './deposit.command.js';

@CommandHandler(DepositCommand)
export class DepositHandler implements ICommandHandler<DepositCommand> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: DepositCommand): Promise<WalletMutationResponse> {
    if (!Number.isSafeInteger(command.accountId) || command.accountId <= 0) {
      throw new BadRequestException('A valid account ID is required.');
    }

    if (
      !Number.isFinite(command.amount) ||
      command.amount <= 0 ||
      Math.abs(command.amount * 100 - Math.round(command.amount * 100)) > 1e-8
    ) {
      throw new BadRequestException(
        'The deposit amount must be positive and have at most two decimal places.',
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
        select: { id: true },
      });

      if (!account) {
        throw new NotFoundException('The requested account does not exist.');
      }

      const transaction = await database.transaction.create({
        data: {
          accountFromId: null,
          accountToId: account.id,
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
