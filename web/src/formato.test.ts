import { expect, it } from 'vitest';
import { faixaDaNoite, formatarDolar, formatarNoite, formatarPeriodo, noiteDe, precoParaCentavos } from './formato';

it('formata dólar', () => {
  expect(formatarDolar(17588).replace(/\s/g, ' ')).toBe('US$ 175,88');
});

it('mostra o horário do observatório mesmo com o navegador em outro fuso', () => {
  expect(new Date().getTimezoneOffset()).toBe(-540); // Tóquio, definido no vite.config.ts
  const periodo = formatarPeriodo('2027-03-14T03:00:00Z', '2027-03-14T10:00:00Z', 'America/New_York');
  expect(periodo).toBe('13/03/2027 22:00 → 14/03/2027 06:00');
  expect(formatarPeriodo('2027-01-10T20:00:00Z', '2027-01-10T22:30:00Z', 'Atlantic/Canary')).toBe(
    '10/01/2027 20:00 → 22:30',
  );
});

it.each([
  ['23,45', 2345],
  ['23.45', 2345],
  ['1,15', 115], // 1.15 * 100 = 114.99999999999999
  ['20', 2000],
  ['0,5', 50],
  ['', null],
  ['-1', null],
  ['1,234', null],
  ['abc', null],
])('lê o preço "%s"', (texto, centavos) => {
  expect(precoParaCentavos(texto)).toBe(centavos);
});

it('a noite vai de meio-dia a meio-dia, no relógio do observatório', () => {
  const canary = 'Atlantic/Canary';
  expect(noiteDe('2026-12-23T20:00:00Z', canary)).toBe('2026-12-23');
  expect(noiteDe('2026-12-24T00:00:00Z', canary)).toBe('2026-12-23'); // madrugada ainda é a noite anterior
  expect(noiteDe('2026-12-24T12:00:00Z', canary)).toBe('2026-12-24');
  expect(noiteDe('2026-12-24T01:00:00Z', 'America/New_York')).toBe('2026-12-23');
  expect(formatarNoite('2026-12-23')).toBe('Noite de quarta-feira, 23 de dezembro');
});

it('posiciona a sessão na faixa, com a meia-noite no centro', () => {
  const fuso = 'Atlantic/Canary';
  expect(faixaDaNoite('2026-12-24T00:00:00Z', '2026-12-24T06:00:00Z', fuso)).toEqual({ inicio: 50, duracao: 25 });
  expect(faixaDaNoite('2026-12-23T12:00:00Z', '2026-12-24T12:00:00Z', fuso)).toEqual({ inicio: 0, duracao: 100 });
  // O que passa do meio-dia seguinte é cortado, sem vazar da faixa.
  expect(faixaDaNoite('2026-12-24T06:00:00Z', '2026-12-25T00:00:00Z', fuso)).toEqual({ inicio: 75, duracao: 25 });
});
