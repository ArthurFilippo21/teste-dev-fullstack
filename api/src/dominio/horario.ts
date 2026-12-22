import { DateTime } from 'luxon';

const FORMATO_LOCAL = "yyyy-MM-dd'T'HH:mm";

export class HorarioInvalido extends Error {}

/**
 * Converte "2026-12-10T22:00", no horário do observatório, no instante real.
 * O Luxon empurra para a frente um horário que não existe (virada do horário de verão);
 * comparar a ida com a volta detecta esse caso.
 */
export function localParaInstante(local: string, fuso: string): Date {
  const data = DateTime.fromFormat(local, FORMATO_LOCAL, { zone: fuso });
  if (!data.isValid) throw new HorarioInvalido('Data e hora inválidas');
  if (data.toFormat(FORMATO_LOCAL) !== local) {
    throw new HorarioInvalido('Esse horário não existe no fuso do observatório');
  }
  // Na volta ao horário normal, a mesma hora acontece duas vezes: vale a primeira.
  return new Date(Math.min(...data.getPossibleOffsets().map((d) => d.toMillis())));
}
