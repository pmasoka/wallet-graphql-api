import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { GraphQLModule } from '@nestjs/graphql';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AppResolver } from './app.resolver.js';
import { DepositHandler } from './commands/deposit/deposit.handler.js';
import { TransferHandler } from './commands/transfer/transfer.handler.js';
import { WithdrawHandler } from './commands/withdraw/withdraw.handler.js';
import {
  LEDGER_SERVICE,
  STATS_SERVICE,
} from './clients/wallet-client.constants.js';
import { GetUserHandler } from './queries/get-user/get-user.handler.js';

@Module({
  imports: [
    CqrsModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground: false,
      plugins: [ApolloServerPluginLandingPageLocalDefault()],
    }),
    ClientsModule.register([
      {
        name: LEDGER_SERVICE,
        transport: Transport.TCP,
        options: {
          host: process.env.LEDGER_HOST ?? '127.0.0.1',
          port: Number(process.env.LEDGER_PORT ?? 3918),
        },
      },
      {
        name: STATS_SERVICE,
        transport: Transport.TCP,
        options: {
          host: process.env.STATS_HOST ?? '127.0.0.1',
          port: Number(process.env.STATS_PORT ?? 3919),
        },
      },
    ]),
  ],
  providers: [
    AppResolver,
    GetUserHandler,
    DepositHandler,
    WithdrawHandler,
    TransferHandler,
  ],
})
export class AppModule {}
