import { HorarioInvalido, localParaInstante } from './horario';

describe('localParaInstante', () => {
  it('interpreta a data no fuso do observatório', () => {
    expect(localParaInstante('2026-12-10T22:00', 'America/New_York').toISOString()).toBe('2026-12-11T03:00:00.000Z');
    expect(localParaInstante('2026-12-15T20:00', 'Atlantic/Canary').toISOString()).toBe('2026-12-15T20:00:00.000Z');
  });

  it('recusa horário que não existe na virada do horário de verão', () => {
    expect(() => localParaInstante('2027-03-14T02:30', 'America/New_York')).toThrow(HorarioInvalido);
  });

  it.each(['2026-02-30T10:00', 'amanhã', '2026-12-10', '2026-12-10T22:00Z', ''])('recusa "%s"', (entrada) => {
    expect(() => localParaInstante(entrada, 'America/New_York')).toThrow(HorarioInvalido);
  });
});
