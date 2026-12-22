import type { Reserva } from '../api';
import { formatarPeriodo } from '../formato';

/** Alvo, observatório e período, sempre no horário local do observatório. */
export function ResumoSessao({ sessao }: { sessao: Reserva['sessao'] }) {
  const { alvo, inicio, fim, observatorio } = sessao;
  return (
    <div>
      <h2 className="text-lg font-semibold break-words">{alvo}</h2>
      <p className="text-slate-300">{observatorio.nome}</p>
      <p>{formatarPeriodo(inicio, fim, observatorio.fuso)}</p>
      <p className="text-sm text-slate-300">Horário local do observatório ({observatorio.fuso})</p>
    </div>
  );
}
