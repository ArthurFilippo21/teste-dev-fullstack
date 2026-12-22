import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { SomentePapel, type Usuario, UsuarioAtual } from '../auth/autenticacao';
import { IdPipe } from '../comum/erros';
import { ReservasService } from './reservas.service';

@Controller()
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  @SomentePapel('ASTRONOMO')
  @Post('sessoes/:id/reservas')
  reservar(@Param('id', IdPipe) sessaoId: string, @UsuarioAtual() usuario: Usuario) {
    return this.reservas.reservar(sessaoId, usuario.id);
  }

  @SomentePapel('ORGANIZADOR')
  @Get('sessoes/:id/reservas')
  daSessao(@Param('id', IdPipe) sessaoId: string) {
    return this.reservas.listarDaSessao(sessaoId);
  }

  @SomentePapel('ASTRONOMO')
  @Get('me/reservas')
  minhas(@UsuarioAtual() usuario: Usuario) {
    return this.reservas.listarDoAstronomo(usuario.id);
  }

  @Get('reservas/:id')
  buscar(@Param('id', IdPipe) id: string, @UsuarioAtual() usuario: Usuario) {
    return this.reservas.buscar(id, usuario);
  }

  @Post('reservas/:id/cancelar')
  @HttpCode(200)
  cancelar(@Param('id', IdPipe) id: string, @UsuarioAtual() usuario: Usuario) {
    return this.reservas.cancelar(id, usuario);
  }
}
