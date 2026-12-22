import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { fraseDoErro } from '../mensagens';
import { Aviso, Botao } from './ui';

type Props<T> = {
  consulta: UseQueryResult<T>;
  estaVazia: (dados: T) => boolean;
  vazia: string;
  children: (dados: T) => ReactNode;
};

/** Os quatro estados de toda lista: carregando, erro com nova tentativa, vazia e com dados. */
export function EstadoLista<T>({ consulta, estaVazia, vazia, children }: Props<T>) {
  const { data, isError, error, isFetching, isPending, refetch } = consulta;
  return (
    <div aria-busy={isFetching} className="space-y-4">
      {isPending && <p className="text-slate-300">Carregando…</p>}
      {isError && (
        <div className="space-y-3">
          <Aviso tipo="erro">{fraseDoErro(error)}</Aviso>
          <Botao variante="secundario" disabled={isFetching} onClick={() => void refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}
      {data !== undefined &&
        (estaVazia(data) ? <p className="text-slate-300">{vazia}</p> : children(data))}
    </div>
  );
}
