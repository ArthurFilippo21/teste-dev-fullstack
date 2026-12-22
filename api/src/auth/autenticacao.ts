import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Papel } from '@prisma/client';
import type { Request } from 'express';
import { naoAutenticado, semPermissao } from '../comum/erros';

export type Usuario = { id: string; papel: Papel };
type Payload = { sub: string; papel: Papel };
type RequestAutenticado = Request & { usuario: Usuario };

const PUBLICO = 'publico';
const PAPEL = 'papel';

/** Libera a rota sem token. Sem este decorator, toda rota exige login. */
export const Publico = () => SetMetadata(PUBLICO, true);
export const SomentePapel = (papel: Papel) => SetMetadata(PAPEL, papel);

/** Única fonte de identidade da API: o token já verificado pelo guard. */
export const UsuarioAtual = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<RequestAutenticado>().usuario,
);

@Injectable()
export class AutenticacaoGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext) {
    const alvos = [ctx.getHandler(), ctx.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(PUBLICO, alvos)) return true;

    const req = ctx.switchToHttp().getRequest<RequestAutenticado>();
    const [tipo, token] = req.headers.authorization?.split(' ') ?? [];
    if (tipo !== 'Bearer' || !token) throw naoAutenticado();
    const payload = await this.jwt.verifyAsync<Payload>(token).catch(() => {
      throw naoAutenticado();
    });
    req.usuario = { id: payload.sub, papel: payload.papel };

    const papel = this.reflector.getAllAndOverride<Papel | undefined>(PAPEL, alvos);
    if (papel && papel !== payload.papel) throw semPermissao();
    return true;
  }
}
