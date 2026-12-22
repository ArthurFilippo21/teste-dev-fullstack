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
    if (!cancelar.isPending) cancelar.reset(); // no meio do envio, reabilitaria o botão
    dialogo.current?.showModal();
  }

  return (
    <>
      <Botao variante="secundario" onClick={abrir} className="w-full">
        Cancelar reserva
        <span className="sr-only"> de {de ?? reserva.sessao.alvo}</span>
      </Botao>
      <dialog
        ref={dialogo}
        aria-labelledby={idTitulo}
        className="m-auto w-[calc(100%-2rem)] max-w-sm overscroll-contain rounded-xs border border-suave/60 bg-superficie p-6 text-white backdrop:bg-black/80"
      >
        <div className="space-y-4">
          <h2 id={idTitulo} className="text-xl font-bold">
            Cancelar esta reserva?
          </h2>
          <p className="wrap-anywhere">
            {de && `${de}, `}
            {reserva.sessao.alvo}. O lugar fica livre para outra pessoa.
          </p>
          {cancelar.isError && <Aviso tipo="erro" focar>{fraseDoErro(cancelar.error)}</Aviso>}
          <div className="flex flex-wrap gap-3">
            <Botao variante="secundario" onClick={() => dialogo.current?.close()}>
              Voltar
            </Botao>
            <Botao disabled={cancelar.isPending} onClick={() => cancelar.mutate(reserva.id)}>
              {cancelar.isPending ? 'Cancelando…' : 'Sim, cancelar'}
            </Botao>
          </div>
        </div>
      </dialog>
    </>
  );
}
