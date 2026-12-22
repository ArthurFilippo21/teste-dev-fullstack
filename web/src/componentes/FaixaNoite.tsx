import type { Reserva } from '../api';
import { faixaDaNoite } from '../formato';

const HORAS = ['12h', '18h', 'meia-noite', '6h', '12h'];

/** Régua da faixa. A meia-noite fica no centro porque a noite vai de meio-dia a meio-dia. */
export function HorasDaNoite({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`relative h-5 text-xs text-suave ${className}`}>
      {HORAS.map((hora, i) => (
        <span
          key={i}
          style={{ left: `${i * 25}%` }}
          className={`absolute ${i === 0 ? '' : i === 4 ? '-translate-x-full' : '-translate-x-1/2'}`}
        >
          {hora}
        </span>
      ))}
    </div>
  );
}

/** Que parte da noite a sessão ocupa. É apoio visual: o horário também está escrito ao lado. */
export function FaixaNoite({ sessao, apagada }: { sessao: Reserva['sessao']; apagada?: boolean }) {
  const { inicio, duracao } = faixaDaNoite(sessao.inicio, sessao.fim, sessao.observatorio.fuso);
  return (
    <div aria-hidden="true" className="relative h-7 bg-superficie">
      {[25, 50, 75].map((x) => (
        <span key={x} style={{ left: `${x}%` }} className="absolute inset-y-0 w-px bg-linha" />
      ))}
      <span
        style={{ left: `${inicio}%`, width: `${duracao}%` }}
        className={`absolute inset-y-0 min-w-1 rounded-xs ${apagada ? 'bg-linha' : 'bg-lanterna'}`}
      />
    </div>
  );
}
