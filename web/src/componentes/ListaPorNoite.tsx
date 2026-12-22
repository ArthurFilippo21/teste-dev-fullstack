import type { ReactNode } from 'react';
import type { Sessao } from '../api';
import { formatarNoite, noiteDe } from '../formato';
import { HorasDaNoite } from './FaixaNoite';
import { COLUNAS } from './LinhaSessao';

type Props = { sessoes: Sessao[]; titulo: 'h2' | 'h3'; children: (sessao: Sessao) => ReactNode };

/** Quadro de sessões agrupadas por noite, todas na mesma régua de horas. */
export function ListaPorNoite({ sessoes, titulo: Titulo, children }: Props) {
  const noites = new Map<string, Sessao[]>();
  for (const sessao of sessoes) {
    const noite = noiteDe(sessao.inicio, sessao.observatorio.fuso);
    noites.set(noite, [...(noites.get(noite) ?? []), sessao]);
  }
  // A lista vem por instante; com fusos diferentes, a noite local pode sair de ordem.
  const emOrdem = [...noites].sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="@container space-y-10">
      {emOrdem.map(([noite, daNoite]) => (
        <section key={noite} aria-labelledby={`noite-${noite}`}>
          <Titulo id={`noite-${noite}`} className="mb-3 text-lg font-bold">
            {formatarNoite(noite)}
          </Titulo>
          <div className={`hidden ${COLUNAS}`}>
            <HorasDaNoite className="col-start-2 mb-2" />
          </div>
          <ul>{daNoite.map(children)}</ul>
        </section>
      ))}
    </div>
  );
}
