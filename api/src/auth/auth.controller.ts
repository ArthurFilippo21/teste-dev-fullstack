import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hashSync } from 'bcryptjs';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { credenciaisInvalidas } from '../comum/erros';
import { PrismaService } from '../comum/prisma.service';
import { Publico } from './autenticacao';

export class LoginDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Informe um e-mail válido' })
  email: string;

  @MaxLength(200, { message: 'Senha longa demais' })
  @IsNotEmpty({ message: 'Informe a senha' })
  @IsString({ message: 'Informe a senha' })
  senha: string;
}

// Comparado quando o e-mail não existe, para o tempo de resposta não revelar quem tem conta.
const HASH_FICTICIO = hashSync('usuario-inexistente', 10);

@Controller('auth')
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  @Publico()
  @Post('login')
  @HttpCode(200)
  async login(@Body() { email, senha }: LoginDto) {
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });
    const confere = await compare(senha, usuario?.senhaHash ?? HASH_FICTICIO);
    if (!usuario || !confere) throw credenciaisInvalidas();

    const { id, nome, papel } = usuario;
    return { token: await this.jwt.signAsync({ sub: id, papel }), usuario: { id, nome, papel } };
  }
}
