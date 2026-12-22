import { existsSync } from 'node:fs';

/** Carrega o .env da raiz quando a API roda fora do Docker. Variáveis já definidas têm prioridade. */
export function carregarEnv() {
  if (existsSync('../.env')) process.loadEnvFile('../.env');
}

export function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) throw new Error(`Variável de ambiente ${nome} não definida`);
  return valor;
}
