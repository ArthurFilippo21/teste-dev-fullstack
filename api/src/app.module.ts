import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth/auth.controller';
import { AutenticacaoGuard } from './auth/autenticacao';
import { obrigatoria } from './comum/ambiente';
import { FiltroErros } from './comum/erros';
import { PrismaModule } from './comum/prisma.service';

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
  controllers: [AuthController],
  providers: [
    { provide: APP_GUARD, useClass: AutenticacaoGuard },
    { provide: APP_FILTER, useClass: FiltroErros },
  ],
})
export class AppModule {}
