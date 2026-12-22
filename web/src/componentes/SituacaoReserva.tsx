import type { Reserva } from '../api';
import { formatarDolar } from '../formato';
import { CancelarReserva } from './CancelarReserva';

/** Valor, status e, se ainda estiver ativa, o cancelamento. */
export function SituacaoReserva({ reserva, de }: { reserva: Reserva; de?: string }) {
  const ativa = reserva.status === 'ATIVA';
  return (
    <>
      <p>
        <strong>{formatarDolar(reserva.valorCentavos)}</strong> ·{' '}
        <span className={ativa ? 'text-emerald-300' : 'text-slate-300'}>{ativa ? 'Ativa' : 'Cancelada'}</span>
      </p>
      {ativa && <CancelarReserva reserva={reserva} de={de} />}
    </>
  );
}
