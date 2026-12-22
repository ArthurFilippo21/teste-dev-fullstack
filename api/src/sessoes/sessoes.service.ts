import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { type Campos, erroValidacao } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { HorarioInvalido, localParaInstante } from '../dominio/horario';
import { calcularValorCentavos } from '../dominio/valor';
import { type CriarSessaoDto, ehDataSimples, type ListarSessoesDto } from './sessoes.dto';

const POR_PAGINA = 10;
const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
const DURACAO_MAXIMA_H = 24;

/** Um dia sem hora entra inteiro no período. Datas simples valem em UTC. */
const fimDoPeriodo = (ate: string) => new Date(Date.parse(ate) + (ehDataSimples(ate) ? DIA_MS : 0));

/** Ocupação e reserva de quem pergunta vêm junto com as sessões, sem uma consulta por sessão. */
const selecao = (usuarioId: string) =>
  ({
    id: true,
    alvo: true,
    inicio: true,
    fim: true,
    lugares: true,
    precoHoraCentavos: true,
    observatorio: { select: { id: true, nome: true, fuso: true } },
    _count: { select: { reservas: { where: { status: 'ATIVA' } } } },
    reservas: { where: { status: 'ATIVA', astronomoId: usuarioId }, select: { id: true } },
  }) satisfies Prisma.SessaoSelect;

type SessaoSelecionada = Prisma.SessaoGetPayload<{ select: ReturnType<typeof selecao> }>;

const paraResposta = ({ _count, reservas, ...sessao }: SessaoSelecionada) => ({
  ...sessao,
  valorCentavos: calcularValorCentavos(sessao.inicio, sessao.fim, sessao.precoHoraCentavos),
  lugaresOcupados: _count.reservas,
  minhaReservaId: reservas[0]?.id ?? null,
});

@Injectable()
export class SessoesService {
  constructor(private readonly prisma: PrismaService) {}

  async listar({ de, ate, pagina }: ListarSessoesDto, usuarioId: string) {
    const desde = de ? new Date(de) : new Date();
    const antesDe = ate ? fimDoPeriodo(ate) : new Date(desde.getTime() + 7 * DIA_MS);
    if (antesDe <= desde) throw erroValidacao({ ate: 'O fim do período precisa ser depois do início' });

    const where: Prisma.SessaoWhereInput = { inicio: { gte: desde, lt: antesDe } };
    const [sessoes, total] = await Promise.all([
      this.prisma.sessao.findMany({
        where,
        orderBy: [{ inicio: 'asc' }, { id: 'asc' }], // id desempata, para a paginação ser estável
        skip: (pagina - 1) * POR_PAGINA,
        take: POR_PAGINA,
        select: selecao(usuarioId),
      }),
      this.prisma.sessao.count({ where }),
    ]);
    return { itens: sessoes.map(paraResposta), pagina, porPagina: POR_PAGINA, total };
  }

  async criar({ inicioLocal, fimLocal, ...dados }: CriarSessaoDto, usuarioId: string) {
    const observatorio = await this.prisma.observatorio.findUnique({ where: { id: dados.observatorioId } });
    if (!observatorio) throw erroValidacao({ observatorioId: 'Este observatório não existe' });

    const campos: Campos = {};
    const converter = (campo: string, local: string) => {
      try {
        return localParaInstante(local, observatorio.fuso);
      } catch (erro) {
        if (!(erro instanceof HorarioInvalido)) throw erro;
        campos[campo] = erro.message;
        return undefined;
      }
    };
    const inicio = converter('inicioLocal', inicioLocal);
    const fim = converter('fimLocal', fimLocal);
    if (!inicio || !fim) throw erroValidacao(campos);

    // Compara instantes, não os textos: é a duração real que importa.
    if (fim <= inicio) throw erroValidacao({ fimLocal: 'O fim precisa ser depois do início' });
    if (fim.getTime() - inicio.getTime() > DURACAO_MAXIMA_H * HORA_MS) {
      throw erroValidacao({ fimLocal: `A sessão pode durar até ${DURACAO_MAXIMA_H} horas` });
    }

    const sessao = await this.prisma.sessao.create({
      data: { ...dados, inicio, fim },
      select: selecao(usuarioId),
    });
    return paraResposta(sessao);
  }
}
