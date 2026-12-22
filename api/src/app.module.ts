import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth/auth.controller';
import { AutenticacaoGuard } from './auth/autenticacao';
import { obrigatoria } from './comum/ambiente';
import { FiltroErros } from './comum/erros';
import { PrismaModule } from './comum/prisma.service';
import { ObservatoriosController } from './observatorios/observatorios.controller';
import { ReservasController } from './reservas/reservas.controller';
import { ReservasService } from './reservas/reservas.service';
import { SessoesController } from './sessoes/sessoes.controller';
import { SessoesService } from './sessoes/sessoes.service';

@Module({
  imports: [
    PrismaModule,
    JwtModule.registerAsync({
      useFactory: () => ({
        secret: obrigatoria('JWT_SECRET'),
        signOptions: { expiresIn: '8h', algorithm: 'HS256' },
        verifyOptions: { algorithms: ['HS256'] },
      }),
    }),
  ],
  controllers: [AuthController, ObservatoriosController, SessoesController, ReservasController],
  providers: [
    SessoesService,
    ReservasService,
    { provide: APP_GUARD, useClass: AutenticacaoGuard },
    { provide: APP_FILTER, useClass: FiltroErros },
  ],
})
export class AppModule {}
