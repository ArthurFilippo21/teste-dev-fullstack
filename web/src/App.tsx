import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Navigate, Outlet, Route, Routes } from 'react-router';
import { ErroApi, type Papel } from './api';
import { Cabecalho } from './componentes/Cabecalho';
import { Login } from './paginas/Login';
import { MinhasReservas } from './paginas/MinhasReservas';
import { Painel } from './paginas/Painel';
import { Sessoes } from './paginas/Sessoes';
import { useLogin } from './login';

const INICIO: Record<Papel, string> = { ASTRONOMO: '/sessoes', ORGANIZADOR: '/painel' };

/** Conforto de navegação; quem protege os dados de verdade é a API. */
function RotaProtegida({ papel }: { papel: Papel }) {
  const login = useLogin();
  if (!login) return <Navigate to="/login" replace />;
  if (login.usuario.papel !== papel) return <Navigate to={INICIO[login.usuario.papel]} replace />;
  return (
    <>
      <Cabecalho usuario={login.usuario} />
      <main id="conteudo" className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <Outlet />
      </main>
    </>
  );
}

const criarQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Repete uma vez falha de rede ou do servidor; repetir um 4xx não muda nada.
        retry: (falhas, erro) => falhas < 1 && !(erro instanceof ErroApi && erro.status >= 400 && erro.status < 500),
      },
    },
  });

/** A chave por usuário descarta o cache no logout: ninguém vê os dados de quem usou antes. */
export function App() {
  const login = useLogin();
  return <AppDoUsuario key={login?.usuario.id ?? 'visitante'} />;
}

function AppDoUsuario() {
  const [cliente] = useState(criarQueryClient);
  const login = useLogin();
  const inicio = login ? INICIO[login.usuario.papel] : '/login';
  return (
    <QueryClientProvider client={cliente}>
      <Routes>
        <Route path="/login" element={login ? <Navigate to={inicio} replace /> : <Login />} />
        <Route element={<RotaProtegida papel="ASTRONOMO" />}>
          <Route path="/sessoes" element={<Sessoes />} />
          <Route path="/minhas-reservas" element={<MinhasReservas />} />
        </Route>
        <Route element={<RotaProtegida papel="ORGANIZADOR" />}>
          <Route path="/painel" element={<Painel />} />
        </Route>
        <Route path="*" element={<Navigate to={inicio} replace />} />
      </Routes>
    </QueryClientProvider>
  );
}
