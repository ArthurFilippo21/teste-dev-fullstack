import type { Reserva } from '../api';
import { formatarPeriodo } from '../formato';

type Props = { sessao: Reserva['sessao']; nivel?: 'h2' | 'h3' };

/** Alvo, observatório e período, sempre no horário local do observatório. */
export function ResumoSessao({ sessao, nivel: Titulo = 'h2' }: Props) {
  const { alvo, inicio, fim, observatorio } = sessao;
  return (
    <div>
      <Titulo className="text-lg font-semibold break-words">{alvo}</Titulo>
      <p className="text-slate-300">{observatorio.nome}</p>
      <p>{formatarPeriodo(inicio, fim, observatorio.fuso)}</p>
      <p className="text-sm text-slate-300">Horário local do observatório ({observatorio.fuso})</p>
    </div>
  );
}
