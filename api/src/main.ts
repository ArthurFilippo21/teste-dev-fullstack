import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { carregarEnv } from './comum/ambiente';
import { configurar } from './configurar';

async function iniciar() {
  carregarEnv();
  const app = configurar(await NestFactory.create(AppModule));
  app.enableShutdownHooks();
  await app.listen(process.env.API_PORT ?? 3333);
}

void iniciar();
