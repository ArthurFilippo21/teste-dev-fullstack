import { NavLink } from 'react-router';
import { apagarLogin, type LoginAtivo } from '../login';

const LINKS = {
  ASTRONOMO: [
    ['/sessoes', 'Sessões'],
    ['/minhas-reservas', 'Minhas reservas'],
  ],
  ORGANIZADOR: [['/painel', 'Painel']],
} as const;

export function Cabecalho({ usuario }: { usuario: LoginAtivo['usuario'] }) {
  return (
    <header className="border-b border-linha">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:bg-white focus:p-3 focus:text-black">
        Pular para o conteúdo
      </a>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 px-4 pt-3 sm:px-6">
        <span className="font-titulo font-extrabold font-stretch-[125%]">Céu Remoto</span>
        <nav aria-label="Principal" className="order-last flex w-full gap-6 sm:order-none sm:w-auto">
          {LINKS[usuario.papel].map(([para, texto]) => (
            <NavLink
              key={para}
              to={para}
              className="border-b-3 border-transparent py-3 text-suave hover:text-white aria-[current=page]:border-lanterna aria-[current=page]:text-white"
            >
              {texto}
            </NavLink>
          ))}
        </nav>
        <span className="ml-auto max-w-36 truncate text-sm text-suave sm:max-w-60">{usuario.nome}</span>
        <button type="button" onClick={apagarLogin} className="-ml-4 min-h-11 font-semibold hover:underline">
          Sair
        </button>
      </div>
    </header>
  );
}
