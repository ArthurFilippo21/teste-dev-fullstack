import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import { obrigatoria } from './comum/ambiente';
import { errosDeValidacao } from './comum/erros';

/** Configuração compartilhada entre o servidor e os testes de integração. */
export function configurar(app: INestApplication) {
  app.use(helmet());
  app.enableCors({ origin: obrigatoria('CORS_ORIGEM') });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: errosDeValidacao,
    }),
  );
  return app;
}
