import type { ICommand } from '@nestjs/cqrs';

export class TransferCommand implements ICommand {
  constructor(
    public readonly fromAccountId: number,
    public readonly toAccountId: number,
    public readonly amount: number,
  ) {}
}
