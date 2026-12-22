import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
  ParseUUIDPipe,
  ValidationError,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

export type Campos = Record<string, string>;

export class ErroApi extends HttpException {
  constructor(status: number, codigo: string, mensagem: string, campos?: Campos) {
    super({ codigo, mensagem, campos }, status);
  }
}

export const erroValidacao = (campos: Campos) => new ErroApi(400, 'VALIDACAO', 'Dados inválidos', campos);
export const naoAutenticado = () => new ErroApi(401, 'NAO_AUTENTICADO', 'Faça login para continuar');
export const credenciaisInvalidas = () => new ErroApi(401, 'CREDENCIAIS_INVALIDAS', 'E-mail ou senha incorretos');
export const semPermissao = () => new ErroApi(403, 'SEM_PERMISSAO', 'Você não tem permissão para isso');
export const naoEncontrado = (oque: string) => new ErroApi(404, 'NAO_ENCONTRADO', `${oque} não existe`);
export const sobreposicao = () => new ErroApi(409, 'SOBREPOSICAO', 'Você já tem outra sessão nesse horário');
export const sessaoLotada = () => new ErroApi(409, 'SESSAO_LOTADA', 'Esta sessão acabou de lotar');
export const sessaoEncerrada = () => new ErroApi(409, 'SESSAO_ENCERRADA', 'Esta sessão já terminou');

export function errosDeValidacao(erros: ValidationError[]) {
  const campos: Campos = {};
  for (const { property, constraints = {} } of erros) {
    campos[property] = constraints.whitelistValidation
      ? 'Campo não permitido'
      : (Object.values(constraints)[0] ?? 'Valor inválido');
  }
  return erroValidacao(campos);
}

export const IdPipe = new ParseUUIDPipe({ exceptionFactory: () => erroValidacao({ id: 'Id inválido' }) });

/** P2024 e P2028: não sobrou conexão ou transação a tempo. Nada foi gravado; vale tentar de novo. */
const ehFilaCheia = (erro: unknown) =>
  erro instanceof Prisma.PrismaClientKnownRequestError && ['P2024', 'P2028'].includes(erro.code);

const GENERICOS: Record<number, [codigo: string, mensagem: string]> = {
  400: ['VALIDACAO', 'Requisição inválida'],
  404: ['NAO_ENCONTRADO', 'Rota não existe'],
};

/** Toda resposta de erro sai como { codigo, mensagem, campos? }, sem detalhes internos. */
@Catch()
export class FiltroErros implements ExceptionFilter {
  private readonly logger = new Logger(FiltroErros.name);

  catch(erro: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (erro instanceof ErroApi) return res.status(erro.getStatus()).json(erro.getResponse());

    // Erros do próprio framework: JSON malformado, rota inexistente, corpo grande demais.
    const status = erro instanceof HttpException ? erro.getStatus() : (erro as { status?: number })?.status;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      const [codigo, mensagem] = GENERICOS[status] ?? ['REQUISICAO_INVALIDA', 'Requisição inválida'];
      return res.status(status).json({ codigo, mensagem });
    }

    this.logger.error(erro instanceof Error ? erro.stack : erro);
    if (ehFilaCheia(erro)) {
      return res.status(503).json({ codigo: 'INDISPONIVEL', mensagem: 'Muita gente ao mesmo tempo. Tente de novo.' });
    }
    return res.status(500).json({ codigo: 'ERRO_INTERNO', mensagem: 'Erro inesperado. Tente de novo.' });
  }
}
