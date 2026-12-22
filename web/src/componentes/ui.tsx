import type { ComponentProps, ReactNode } from 'react';

const VARIANTES = {
  primario: 'bg-lanterna text-black hover:bg-lanterna-clara',
  secundario: 'border border-suave text-white hover:bg-superficie',
};

type BotaoProps = ComponentProps<'button'> & { variante?: keyof typeof VARIANTES };

export function Botao({ variante = 'primario', className = '', ...props }: BotaoProps) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-xs px-4 py-2 font-semibold disabled:cursor-not-allowed disabled:border-transparent disabled:bg-superficie disabled:text-suave ${VARIANTES[variante]} ${className}`}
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
  'min-h-11 w-full min-w-0 rounded-xs border border-suave/60 bg-superficie px-3 py-2 text-white aria-invalid:border-alerta';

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
        <p id={`${id}-dica`} className="text-sm text-suave">
          {dica}
        </p>
      )}
      {erro && (
        <p id={`${id}-erro`} className="text-sm text-alerta">
          {erro}
        </p>
      )}
    </div>
  );
}

type AvisoProps = { tipo: 'erro' | 'sucesso'; focar?: boolean; children: ReactNode };

// Fora do componente para ser estável: o React só a chama ao montar, não a cada render.
const receberFoco = (elemento: HTMLElement | null) => elemento?.focus();

/** `focar`: use quando o botão clicado some ou fica desabilitado, para o teclado não perder a posição. */
export function Aviso({ tipo, focar, children }: AvisoProps) {
  const erro = tipo === 'erro';
  return (
    <p
      ref={focar ? receberFoco : undefined}
      tabIndex={focar ? -1 : undefined}
      role={erro ? 'alert' : 'status'}
      className={`border-l-4 bg-superficie px-3 py-2 wrap-anywhere ${erro ? 'border-alerta text-alerta' : 'border-osso text-osso'}`}
    >
      {children}
    </p>
  );
}

export const Titulo = ({ children }: { children: string }) => (
  <>
    <title>{`${children} · Céu Remoto`}</title>
    <h1 className="mb-8 text-4xl leading-none font-bold tracking-tight font-stretch-[118%] sm:text-5xl">{children}</h1>
  </>
);
