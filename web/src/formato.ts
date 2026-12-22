const dolar = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'USD' });

export const formatarDolar = (centavos: number) => dolar.format(centavos / 100);

/** Período no horário local do observatório, nunca no do navegador. */
export function formatarPeriodo(inicio: string, fim: string, fuso: string) {
  const data = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, dateStyle: 'short' });
  const hora = new Intl.DateTimeFormat('pt-BR', { timeZone: fuso, timeStyle: 'short' });
  const [de, ate] = [new Date(inicio), new Date(fim)];
  const [diaDe, diaAte] = [data.format(de), data.format(ate)];
  return `${diaDe} ${hora.format(de)} → ${diaDe === diaAte ? '' : `${diaAte} `}${hora.format(ate)}`;
}

/** "23,45" → 2345. Lê os dígitos como texto: multiplicar 23.45 por 100 daria erro de ponto flutuante. */
export function precoParaCentavos(texto: string): number | null {
  const partes = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(texto.trim());
  if (!partes) return null;
  return Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0'));
}
