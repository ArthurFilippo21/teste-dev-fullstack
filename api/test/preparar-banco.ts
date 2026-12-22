import { execSync } from 'node:child_process';
import { carregarEnv, obrigatoria } from '../src/comum/ambiente';

/** Aponta tudo para o banco de teste e aplica as migrations de verdade. */
export default function prepararBanco() {
  carregarEnv();
  const url = obrigatoria('DATABASE_URL_TEST');
  // Os testes apagam os dados: nunca rodar contra outro banco.
  if (!new URL(url).pathname.endsWith('_test')) throw new Error('DATABASE_URL_TEST precisa terminar em _test');
  process.env.DATABASE_URL = url;
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env });
}
