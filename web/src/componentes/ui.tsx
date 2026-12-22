import type { ComponentProps, ReactNode } from 'react';

const VARIANTES = {
  primario: 'bg-amber-300 text-slate-950 hover:bg-amber-200',
  secundario: 'border border-slate-500 text-slate-100 hover:bg-slate-800',
  perigo: 'bg-red-300 text-slate-950 hover:bg-red-200',
};

type BotaoProps = ComponentProps<'button'> & { variante?: keyof typeof VARIANTES };

export function Botao({ variante = 'primario', className = '', ...props }: BotaoProps) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-lg px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:border-transparent disabled:bg-slate-800 disabled:text-slate-400 ${VARIANTES[variante]} ${className}`}
    />
  );
}

type CampoProps = ComponentProps<'input'> & { id: string; rotulo: string; erro?: string; dica?: ReactNode };

/** Rótulo, dica e erro ligados ao campo, para leitor de tela e clique no rótulo. */
export function Campo({ id, rotulo, erro, dica, ...props }: CampoProps) {
  return (
    <Rotulado id={id} rotulo={rotulo} erro={erro} dica={dica}>
      <input id={id} {...descricao(id, erro, dica)} {...props} className={ESTILO_CAMPO} />
    </Rotulado>
  );
}

export const ESTILO_CAMPO =
  'min-h-11 w-full min-w-0 rounded-lg border border-slate-500 bg-slate-900 px-3 py-2 text-slate-100 aria-invalid:border-red-300';

export const descricao = (id: string, erro?: string, dica?: ReactNode) => ({
  'aria-invalid': erro ? true : undefined,
  'aria-describedby': [dica && `${id}-dica`, erro && `${id}-erro`].filter(Boolean).join(' ') || undefined,
});

type RotuladoProps = { id: string; rotulo: string; erro?: string; dica?: ReactNode; children: ReactNode };

export function Rotulado({ id, rotulo, erro, dica, children }: RotuladoProps) {
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={id} className="block font-medium">
        {rotulo}
      </label>
      {children}
      {dica && (
        <p id={`${id}-dica`} className="text-sm text-slate-300">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="text-sm text-red-300">
          {erro}
        </p>
      )}
    </div>
  );
}

type AvisoProps = { tipo: 'erro' | 'sucesso'; focar?: boolean; children: ReactNode };

// Fora do componente para ser estável: o React só a chama ao montar, não a cada render.
const receberFoco = (elemento: HTMLElement | null) => elemento?.focus();

/** `focar`: use quando o aviso toma o lugar do botão clicado, para o teclado não perder a posição. */
export function Aviso({ tipo, focar, children }: AvisoProps) {
  const erro = tipo === 'erro';
  return (
    <p
      ref={focar ? receberFoco : undefined}
      tabIndex={focar ? -1 : undefined}
      role={erro ? 'alert' : 'status'}
      className={`rounded-lg border px-3 py-2 ${erro ? 'border-red-300 text-red-200' : 'border-emerald-300 text-emerald-200'}`}
    >
      {children}
    </p>
  );
}

export const Cartao = ({ children }: { children: ReactNode }) => (
  <li className="space-y-3 rounded-xl border border-slate-700 bg-slate-900 p-4">{children}</li>
);

export const Titulo = ({ children }: { children: string }) => (
  <>
    <title>{`${children} · Céu Remoto`}</title>
    <h1 className="mb-4 text-2xl font-bold">{children}</h1>
  </>
);
