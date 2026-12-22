import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Usuario } from '../auth/autenticacao';
import { naoAutenticado, naoEncontrado, sessaoEncerrada, sessaoLotada, sobreposicao } from '../comum/erros';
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

const RESERVA_COM_ASTRONOMO = {
  ...RESERVA,
  astronomo: { select: { nome: true, email: true } },
} satisfies Prisma.ReservaSelect;

/** Regra 7: o organizador vê tudo; o astrônomo, só o que é dele. O resto "não existe" (404). */
const visivelPara = ({ id, papel }: Usuario): Prisma.ReservaWhereInput =>
  papel === 'ORGANIZADOR' ? {} : { astronomoId: id };

const jaEncerrou = (sessao: { fim: Date }) => sessao.fim <= new Date();

/**
 * O Prisma não expõe em um campo próprio o SQLSTATE das regras do banco, só a mensagem.
 * O nome da regra identifica o caso sem confundir com outra violação.
 */
const violou = (erro: unknown, regra: string) => erro instanceof Error && erro.message.includes(regra);

@Injectable()
export class ReservasService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Regras 1, 2 e 3. Quem decide é o banco: a constraint reservas_sem_sobreposicao e o trigger
   * reservas_lotacao, que trava a sessão antes de contar. Aqui só se traduz a recusa.
   *
   * O lock do astrônomo põe em fila as reservas dele. Sem isso, INSERTs sobrepostos simultâneos
   * podem esperar uns pelos outros e terminar em deadlock, em vez de violação da constraint.
   * A ordem é sempre astrônomo → sessão.
   */
  async reservar(sessaoId: string, astronomoId: string) {
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const astronomo = await tx.$queryRaw<unknown[]>`
            SELECT 1 FROM usuarios WHERE id = ${astronomoId}::uuid FOR UPDATE`;
          if (astronomo.length === 0) throw naoAutenticado(); // token de um usuário que não existe mais

          const sessao = await tx.sessao.findUnique({
            where: { id: sessaoId },
            include: { reservas: { where: { astronomoId, status: 'ATIVA' }, select: { id: true } } },
          });
          if (!sessao) throw naoEncontrado('Sessão');
          if (jaEncerrou(sessao)) throw sessaoEncerrada();
          // Se o último lugar é de quem está pedindo, o motivo é o horário, não a lotação.
          if (sessao.reservas.length > 0) throw sobreposicao();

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
      if (violou(erro, 'reservas_sem_sobreposicao')) throw sobreposicao();
      if (violou(erro, 'reservas_lotacao')) throw sessaoLotada();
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
          select: RESERVA_COM_ASTRONOMO,
        },
      },
    });
    if (!sessao) throw naoEncontrado('Sessão');
    return sessao.reservas;
  }

  async buscar(id: string, usuario: Usuario) {
    const reserva = await this.prisma.reserva.findFirst({
      where: { id, ...visivelPara(usuario) },
      select: RESERVA_COM_ASTRONOMO,
    });
    if (!reserva) throw naoEncontrado('Reserva');
    return reserva;
  }

  /** Idempotente até a sessão terminar: cancelar de novo devolve a reserva como está, com a data do primeiro cancelamento. */
  async cancelar(id: string, usuario: Usuario) {
    const { sessao } = await this.buscar(id, usuario);
    if (jaEncerrou(sessao)) throw sessaoEncerrada();
    await this.prisma.reserva.updateMany({
      where: { id, status: 'ATIVA', ...visivelPara(usuario) },
      data: { status: 'CANCELADA', canceladaEm: new Date() },
    });
    return this.buscar(id, usuario);
  }
}
