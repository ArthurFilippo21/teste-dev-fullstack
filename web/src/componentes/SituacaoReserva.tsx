import type { Reserva } from '../api';
import { useCancelar } from '../consultas';
import { formatarDolar } from '../formato';
import { CancelarReserva } from './CancelarReserva';
import { Aviso } from './ui';

/** Valor, status e, se ainda estiver ativa, o cancelamento. */
export function SituacaoReserva({ reserva, de }: { reserva: Reserva; de?: string }) {
  const cancelar = useCancelar(); // fica aqui para sobreviver ao botão, que some ao cancelar
  // Vale a resposta do cancelamento, mesmo que a atualização da lista tenha falhado.
  const ativa = reserva.status === 'ATIVA' && !cancelar.isSuccess;
  const encerrada = new Date(reserva.sessao.fim) <= new Date();
  return (
    <>
      <div>
        <p className="font-titulo text-2xl leading-tight font-bold tabular-nums">
          {formatarDolar(reserva.valorCentavos)}
        </p>
        <p className="text-sm text-suave">{!ativa ? 'Cancelada' : encerrada ? 'Encerrada' : 'Ativa'}</p>
      </div>
      {ativa && !encerrada && <CancelarReserva reserva={reserva} de={de} cancelar={cancelar} />}
      {cancelar.isSuccess && (
        <Aviso tipo="sucesso" focar>
          Reserva cancelada
        </Aviso>
      )}
    </>
  );
}
