import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Transport, type MicroserviceOptions } from '@nestjs/microservices';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const port = Number(process.env.STATS_PORT ?? 3919);
  const host = process.env.STATS_HOST ?? '0.0.0.0';

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.TCP,
      options: {
        host,
        port,
      },
    },
  );

  app.enableShutdownHooks();
  await app.listen();

  console.log(`Wallet statistics service listening on TCP ${host}:${port}`);
}

await bootstrap();
