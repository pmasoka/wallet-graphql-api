import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../src/prisma/prisma.module.js';
import { WalletModule } from './wallet/wallet.module.js';

@Module({
  imports: [PrismaModule, WalletModule],
})
export class AppModule {}
