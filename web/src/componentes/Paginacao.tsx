import type { Pagina } from '../api';
import { Botao } from './ui';

type Props = { dados: Pagina<unknown>; carregando: boolean; aoMudar: (pagina: number) => void };

export function Paginacao({ dados: { pagina, porPagina, total }, carregando, aoMudar }: Props) {
  const ultima = Math.max(1, Math.ceil(total / porPagina));
  if (ultima === 1) return null;
  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-2 border-t border-linha pt-6">
      <Botao variante="secundario" disabled={carregando || pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
        Anterior
      </Botao>
      <span aria-live="polite" className="tabular-nums">
        Página {pagina} de {ultima}
      </span>
      <Botao variante="secundario" disabled={carregando || pagina >= ultima} onClick={() => aoMudar(pagina + 1)}>
        Próxima
      </Botao>
    </nav>
  );
}
