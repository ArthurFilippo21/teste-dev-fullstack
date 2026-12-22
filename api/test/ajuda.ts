import 'reflect-metadata';
import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { NestFactory } from '@nestjs/core';
import type { Papel, Sessao } from '@prisma/client';
import { hash } from 'bcryptjs';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/comum/prisma.service';
import { configurar } from '../src/configurar';

export const SENHA = 'senha-de-teste';

export async function subirApi() {
  const app: INestApplication = configurar(await NestFactory.create(AppModule, { logger: ['error'] }));
  await app.listen(0); // servidor de verdade: as requisições simultâneas passam pela rede
  const prisma = app.get(PrismaService);
  const jwt = app.get(JwtService);
  const senhaHash = await hash(SENHA, 4);
  let sequencia = 0;

  return {
    app,
    prisma,
    http: () => request(app.getHttpServer()),
    limpar: () => prisma.$executeRaw`TRUNCATE reservas, sessoes, usuarios, observatorios`,

    async criarUsuario(papel: Papel = 'ASTRONOMO') {
      const n = ++sequencia;
      const { id, email } = await prisma.usuario.create({
        data: { nome: `Pessoa ${n}`, email: `pessoa${n}@teste.dev`, senhaHash, papel },
      });
      return { id, email, auth: `Bearer ${jwt.sign({ sub: id, papel })}` };
    },

    criarObservatorio: (fuso = 'America/New_York') =>
      prisma.observatorio.create({ data: { nome: 'Observatório de teste', fuso } }),

    async criarSessao(inicio: string, fim: string, dados: Partial<Sessao> = {}) {
      const observatorioId = dados.observatorioId ?? (await this.criarObservatorio()).id;
      return prisma.sessao.create({
        data: { alvo: 'Órion', lugares: 5, precoHoraCentavos: 2000, ...dados, observatorioId, inicio, fim },
      });
    },
  };
}

export type Api = Awaited<ReturnType<typeof subirApi>>;
