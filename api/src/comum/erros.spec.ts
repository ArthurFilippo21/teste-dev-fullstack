import type { ArgumentsHost } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FiltroErros } from './erros';

it('fila longa demais no banco vira 503, para o cliente tentar de novo', () => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const host = { switchToHttp: () => ({ getResponse: () => res }) } as unknown as ArgumentsHost;
  const erro = new Prisma.PrismaClientKnownRequestError('x', { code: 'P2028', clientVersion: '6' });

  new FiltroErros().catch(erro, host);

  expect(res.status).toHaveBeenCalledWith(503);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'INDISPONIVEL' }));
});
