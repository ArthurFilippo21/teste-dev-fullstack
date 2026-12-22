import { localParaInstante } from './horario';
import { calcularValorCentavos } from './valor';

describe('calcularValorCentavos', () => {
  it.each([
    ['7h30 em Canary', '2026-12-15T20:00', '2026-12-16T03:30', 'Atlantic/Canary', 2345, 17588],
    ['8h em Nova York', '2026-12-10T22:00', '2026-12-11T06:00', 'America/New_York', 2000, 16000],
    ['7h na virada do horário de verão', '2027-03-13T22:00', '2027-03-14T06:00', 'America/New_York', 2000, 14000],
  ])('%s', (_nome, inicio, fim, fuso, preco, esperado) => {
    expect(calcularValorCentavos(localParaInstante(inicio, fuso), localParaInstante(fim, fuso), preco)).toBe(esperado);
  });

  it('arredonda para baixo quando a fração é menor que meio centavo', () => {
    // 1 min a 1000 centavos/h = 16,67; a 980 = 16,33
    const inicio = new Date('2026-01-01T00:00:00Z');
    const fim = new Date('2026-01-01T00:01:00Z');
    expect(calcularValorCentavos(inicio, fim, 1000)).toBe(17);
    expect(calcularValorCentavos(inicio, fim, 980)).toBe(16);
  });
});
