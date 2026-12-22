import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Usuario } from '../auth/autenticacao';
import { naoAutenticado, naoEncontrado, sessaoLotada, sobreposicao } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { calcularValorCentavos } from '../dominio/valor';

const RESERVA = {
  id: true,
  status: true,
  valorCentavos: true,
  criadaEm: true,
  canceladaEm: true,
  sessao: {
    select: {
      id: true,
      alvo: true,
      inicio: true,
      fim: true,
      observatorio: { select: { nome: true, fuso: true } },
    },
  },
} satisfies Prisma.ReservaSelect;

/** Regra 7: o organizador vê tudo; o astrônomo, só o que é dele. O resto "não existe" (404). */
const visivelPara = ({ id, papel }: Usuario): Prisma.ReservaWhereInput =>
  papel === 'ORGANIZADOR' ? {} : { astronomoId: id };

/**
 * O Prisma não expõe o SQLSTATE 23P01 (exclusion_violation) em um campo próprio, só na mensagem.
 * O nome da constraint identifica o caso sem confundir com outra violação.
 */
const ehViolacaoDeSobreposicao = (erro: unknown) =>
  erro instanceof Prisma.PrismaClientUnknownRequestError && erro.message.includes('reservas_sem_sobreposicao');

@Injectable()
export class ReservasService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Regras 1, 2 e 3. Os locks são sempre pegos na ordem astrônomo → sessão, para não haver deadlock:
   * - astrônomo: duas reservas dele entram em fila, e a segunda recebe a violação da constraint
   *   em vez de um possível deadlock entre os dois INSERTs;
   * - sessão: quem conta os lugares já enxerga as reservas confirmadas antes.
   * READ COMMITTED é o que faz a contagem, depois do lock, ver o que a outra transação gravou.
   */
  async reservar(sessaoId: string, astronomoId: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const astronomo = await tx.$queryRaw<unknown[]>`
            SELECT 1 FROM usuarios WHERE id = ${astronomoId}::uuid FOR UPDATE`;
          if (astronomo.length === 0) throw naoAutenticado(); // token de um usuário que não existe mais
          await tx.$queryRaw`SELECT 1 FROM sessoes WHERE id = ${sessaoId}::uuid FOR UPDATE`;

          const sessao = await tx.sessao.findUnique({ where: { id: sessaoId } });
          if (!sessao) throw naoEncontrado('Sessão');
          const ativas = await tx.reserva.findMany({
            where: { sessaoId, status: 'ATIVA' },
            select: { astronomoId: true },
          });
          // Se o último lugar é de quem está pedindo, o motivo é o horário, não a lotação.
          if (ativas.some((r) => r.astronomoId === astronomoId)) throw sobreposicao();
          if (ativas.length >= sessao.lugares) throw sessaoLotada();

          const { inicio, fim, precoHoraCentavos } = sessao;
          return tx.reserva.create({
            data: {
              sessaoId,
              astronomoId,
              inicio,
              fim,
              valorCentavos: calcularValorCentavos(inicio, fim, precoHoraCentavos),
            },
            select: RESERVA,
          });
        },
        // maxWait maior que o padrão (2 s): numa disputa, a fila pelos locks segura conexões do pool.
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 10_000 },
      );
    } catch (erro) {
      if (ehViolacaoDeSobreposicao(erro)) throw sobreposicao();
      throw erro;
    }
  }

  listarDoAstronomo(astronomoId: string) {
    return this.prisma.reserva.findMany({
      where: { astronomoId },
      orderBy: { criadaEm: 'desc' },
      select: RESERVA,
    });
  }

  async listarDaSessao(sessaoId: string) {
    const sessao = await this.prisma.sessao.findUnique({
      where: { id: sessaoId },
      select: {
        reservas: {
          orderBy: { criadaEm: 'desc' },
          select: { ...RESERVA, astronomo: { select: { nome: true, email: true } } },
        },
      },
    });
    if (!sessao) throw naoEncontrado('Sessão');
    return sessao.reservas;
  }

  async buscar(id: string, usuario: Usuario) {
    const reserva = await this.prisma.reserva.findFirst({
      where: { id, ...visivelPara(usuario) },
      select: RESERVA,
    });
    if (!reserva) throw naoEncontrado('Reserva');
    return reserva;
  }

  /** Idempotente: cancelar de novo devolve a reserva como está, com a data do primeiro cancelamento. */
  async cancelar(id: string, usuario: Usuario) {
    await this.prisma.reserva.updateMany({
      where: { id, status: 'ATIVA', ...visivelPara(usuario) },
      data: { status: 'CANCELADA', canceladaEm: new Date() },
    });
    return this.buscar(id, usuario);
  }
}
