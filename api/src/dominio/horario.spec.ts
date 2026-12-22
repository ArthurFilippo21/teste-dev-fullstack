import { HorarioInvalido, localParaInstante } from './horario';

describe('localParaInstante', () => {
  it('interpreta a data no fuso do observatório', () => {
    expect(localParaInstante('2026-12-10T22:00', 'America/New_York').toISOString()).toBe('2026-12-11T03:00:00.000Z');
    expect(localParaInstante('2026-12-15T20:00', 'Atlantic/Canary').toISOString()).toBe('2026-12-15T20:00:00.000Z');
  });

  it('recusa horário que não existe na virada do horário de verão', () => {
    expect(() => localParaInstante('2027-03-14T02:30', 'America/New_York')).toThrow(HorarioInvalido);
  });

  // Sozinho, o Luxon escolhe pela época do ano em que o código roda: em dezembro uma, em julho a outra.
  it.each(['2026-07-01T12:00:00Z', '2026-12-22T12:00:00Z'])(
    'usa a primeira ocorrência de um horário que se repete, rodando em %s',
    (agora) => {
      jest.useFakeTimers({ now: new Date(agora) });
      expect(localParaInstante('2027-11-07T01:30', 'America/New_York').toISOString()).toBe('2027-11-07T05:30:00.000Z');
      jest.useRealTimers();
    },
  );

  it.each(['2026-02-30T10:00', 'amanhã', '2026-12-10', '2026-12-10T22:00Z', ''])('recusa "%s"', (entrada) => {
    expect(() => localParaInstante(entrada, 'America/New_York')).toThrow(HorarioInvalido);
  });
});
