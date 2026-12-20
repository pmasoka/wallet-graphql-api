import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { DepositHandler } from './commands/deposit/deposit.handler.js';
import { GetUserHandler } from './queries/get-user/get-user.handler.js';
import { WalletController } from './wallet.controller.js';

@Module({
  imports: [CqrsModule],
  controllers: [WalletController],
  providers: [GetUserHandler, DepositHandler],
})
export class WalletModule {}
