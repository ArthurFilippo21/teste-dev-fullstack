import { useId, useRef } from 'react';
import type { Reserva } from '../api';
import type { useCancelar } from '../consultas';
import { fraseDoErro } from '../mensagens';
import { Aviso, Botao } from './ui';

type Props = { reserva: Reserva; de?: string; cancelar: ReturnType<typeof useCancelar> };

/** Botão com confirmação. O <dialog> nativo já cuida do foco, do Esc e de prender o teclado. */
export function CancelarReserva({ reserva, de, cancelar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  function abrir() {
    cancelar.reset();
    dialogo.current?.showModal();
  }

  return (
    <>
      <Botao variante="secundario" onClick={abrir}>
        Cancelar reserva
        <span className="sr-only"> de {de ?? reserva.sessao.alvo}</span>
      </Botao>
      <dialog
        ref={dialogo}
        aria-labelledby={idTitulo}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-xl border border-slate-600 bg-slate-900 p-5 text-slate-100 backdrop:bg-black/70"
      >
        <div className="space-y-4">
          <h2 id={idTitulo} className="text-lg font-semibold">
            Cancelar esta reserva?
          </h2>
          <p>
            {de && `${de}, `}
            {reserva.sessao.alvo}. O lugar fica livre para outra pessoa.
          </p>
          {cancelar.isError && <Aviso tipo="erro">{fraseDoErro(cancelar.error)}</Aviso>}
          <div className="flex flex-wrap gap-3">
            <Botao variante="secundario" onClick={() => dialogo.current?.close()}>
              Voltar
            </Botao>
            <Botao variante="perigo" disabled={cancelar.isPending} onClick={() => cancelar.mutate(reserva.id)}>
              {cancelar.isPending ? 'Cancelando…' : 'Sim, cancelar'}
            </Botao>
          </div>
        </div>
      </dialog>
    </>
  );
}
