const HORA_MS = 3_600_000n;

/** Duração real × preço por hora, em centavos inteiros, meio para cima. BigInt evita erro de ponto flutuante. */
export function calcularValorCentavos(inicio: Date, fim: Date, precoHoraCentavos: number): number {
  const ms = BigInt(fim.getTime() - inicio.getTime());
  return Number((ms * BigInt(precoHoraCentavos) + HORA_MS / 2n) / HORA_MS);
}
