import type { Reserva } from '../api';
import { useCancelar } from '../consultas';
import { formatarDolar } from '../formato';
import { CancelarReserva } from './CancelarReserva';
import { Aviso } from './ui';

/** Valor, status e, se ainda estiver ativa, o cancelamento. */
export function SituacaoReserva({ reserva, de }: { reserva: Reserva; de?: string }) {
  const cancelar = useCancelar(); // fica aqui para sobreviver ao botão, que some ao cancelar
  const ativa = reserva.status === 'ATIVA';
  return (
    <>
      <p>
        <strong>{formatarDolar(reserva.valorCentavos)}</strong> ·{' '}
        <span className={ativa ? 'text-emerald-300' : 'text-slate-300'}>{ativa ? 'Ativa' : 'Cancelada'}</span>
      </p>
      {ativa && <CancelarReserva reserva={reserva} de={de} cancelar={cancelar} />}
      {!ativa && cancelar.isSuccess && (
        <Aviso tipo="sucesso" focar>
          Reserva cancelada
        </Aviso>
      )}
    </>
  );
}
