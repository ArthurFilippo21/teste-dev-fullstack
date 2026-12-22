import type { ReactNode } from 'react';
import type { Reserva } from '../api';
import { formatarPeriodo } from '../formato';
import { FaixaNoite, HorasDaNoite } from './FaixaNoite';

/** Colunas do quadro, usadas também pela régua. A largura é a da lista, não a da janela. */
export const COLUNAS =
  '@2xl:grid @2xl:grid-cols-[10.5rem_minmax(0,1fr)_10.5rem] @2xl:gap-x-6 @4xl:grid-cols-[13rem_minmax(0,1fr)_12rem] @4xl:gap-x-8';

type Props = {
  sessao: Reserva['sessao'];
  titulo: 'h2' | 'h3' | 'h4';
  /** A régua fica no topo do grupo quando há espaço para as colunas. */
  reguaNoTopo?: boolean;
  apagada?: boolean;
  acoes: ReactNode;
  children?: ReactNode;
};

/** Uma sessão no quadro: o que é, quando é (no horário local do observatório) e o que dá para fazer. */
export function LinhaSessao({ sessao, titulo: Titulo, reguaNoTopo, apagada, acoes, children }: Props) {
  const { alvo, inicio, fim, observatorio } = sessao;
  return (
    <li className="border-t border-linha py-5">
      <div className={`space-y-4 @2xl:space-y-0 ${COLUNAS}`}>
        <div className="min-w-0">
          <Titulo className="text-xl leading-tight font-bold break-words">{alvo}</Titulo>
          <p className="mt-1 text-suave">{observatorio.nome}</p>
        </div>
        <div className="min-w-0">
          <FaixaNoite sessao={sessao} apagada={apagada} />
          <HorasDaNoite className={`mt-1 ${reguaNoTopo ? '@2xl:hidden' : ''}`} />
          <p className="mt-2 font-semibold tabular-nums">{formatarPeriodo(inicio, fim, observatorio.fuso)}</p>
          <p className="text-sm text-suave">Horário local do observatório ({observatorio.fuso})</p>
        </div>
        <div className="space-y-3">{acoes}</div>
      </div>
      {children}
    </li>
  );
}
