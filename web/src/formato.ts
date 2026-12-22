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

const DIA_MS = 24 * 3_600_000;

/** O que o relógio do observatório marca, como se fosse UTC: serve para contas de calendário, não é um instante. */
function relogioLocal(iso: string, fuso: string): number {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: fuso,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).formatToParts(new Date(iso));
  const n = (tipo: string) => Number(partes.find(({ type }) => type === tipo)?.value);
  return Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'));
}

/** Meio-dia em que a noite começa. Como nos observatórios, ela vai de meio-dia a meio-dia. */
const comecoDaNoite = (relogio: number) => Math.floor((relogio - DIA_MS / 2) / DIA_MS) * DIA_MS + DIA_MS / 2;

/** Dia em que a noite da sessão começou: 01:00 de 24/12 ainda é a noite de "2026-12-23". */
export const noiteDe = (inicio: string, fuso: string) =>
  new Date(comecoDaNoite(relogioLocal(inicio, fuso))).toISOString().slice(0, 10);

export const formatarNoite = (dia: string) =>
  `Noite de ${new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(dia))}`;

/** Onde a sessão cai na noite, em % da faixa. */
export function faixaDaNoite(inicio: string, fim: string, fuso: string) {
  const [de, ate] = [relogioLocal(inicio, fuso), relogioLocal(fim, fuso)];
  const zero = comecoDaNoite(de);
  const pct = (relogio: number) => Math.min(100, ((relogio - zero) / DIA_MS) * 100);
  return { inicio: pct(de), duracao: pct(ate) - pct(de) };
}
