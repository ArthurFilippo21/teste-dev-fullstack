import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { SomentePapel, type Usuario, UsuarioAtual } from '../auth/autenticacao';
import { CriarSessaoDto, ListarSessoesDto } from './sessoes.dto';
import { SessoesService } from './sessoes.service';

@Controller('sessoes')
export class SessoesController {
  constructor(private readonly sessoes: SessoesService) {}

  @Get()
  listar(@Query() filtro: ListarSessoesDto, @UsuarioAtual() usuario: Usuario) {
    return this.sessoes.listar(filtro, usuario.id);
  }

  @SomentePapel('ORGANIZADOR')
  @Post()
  criar(@Body() dados: CriarSessaoDto, @UsuarioAtual() usuario: Usuario) {
    return this.sessoes.criar(dados, usuario.id);
  }
}
