import { NavLink } from 'react-router';
import { encerrarSessao, type SessaoUsuario } from '../sessaoUsuario';
import { Botao } from './ui';

const LINKS = {
  ASTRONOMO: [
    ['/sessoes', 'Sessões'],
    ['/minhas-reservas', 'Minhas reservas'],
  ],
  ORGANIZADOR: [['/painel', 'Painel']],
} as const;

export function Cabecalho({ usuario }: { usuario: SessaoUsuario['usuario'] }) {
  return (
    <header className="border-b border-slate-700 bg-slate-900">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <span className="font-bold text-amber-300">Céu Remoto</span>
        <span className="ml-auto max-w-40 truncate text-sm text-slate-300">{usuario.nome}</span>
        <Botao variante="secundario" onClick={encerrarSessao}>
          Sair
        </Botao>
        <nav aria-label="Principal" className="flex w-full gap-4">
          {LINKS[usuario.papel].map(([para, texto]) => (
            <NavLink
              key={para}
              to={para}
              className="border-b-2 border-transparent py-2 text-slate-200 hover:text-white aria-[current=page]:border-amber-300"
            >
              {texto}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
