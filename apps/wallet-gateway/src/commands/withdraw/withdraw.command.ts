import type { ICommand } from '@nestjs/cqrs';

export class WithdrawCommand implements ICommand {
  constructor(
    public readonly accountId: number,
    public readonly amount: number,
  ) {}
}
