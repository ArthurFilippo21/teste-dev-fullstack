import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import type { Papel, Reserva, Sessao } from '../api';
import { App } from '../App';
import { iniciarSessao } from '../sessaoUsuario';

/** Abre o app de verdade (rotas e proteção incluídas) já logado com o papel pedido. */
export function abrir(caminho: string, papel?: Papel) {
  if (papel) iniciarSessao({ token: 'token', usuario: { id: 'u1', nome: 'Ana', papel } });
  render(
    <MemoryRouter initialEntries={[caminho]}>
      <App />
    </MemoryRouter>,
  );
  return userEvent.setup();
}

export const sessao = (dados: Partial<Sessao> = {}): Sessao => ({
  id: 's1',
  alvo: 'Nebulosa de Órion',
  inicio: '2035-12-11T03:00:00.000Z',
  fim: '2035-12-11T11:00:00.000Z',
  lugares: 3,
  lugaresOcupados: 1,
  precoHoraCentavos: 2000,
  valorCentavos: 16000,
  observatorio: { id: 'o1', nome: 'Observatório Serra Azul', fuso: 'America/New_York' },
  minhaReservaId: null,
  ...dados,
});

export const reserva = (dados: Partial<Reserva> = {}): Reserva => ({
  id: 'r1',
  status: 'ATIVA',
  valorCentavos: 16000,
  criadaEm: '2026-12-01T00:00:00.000Z',
  canceladaEm: null,
  sessao: sessao(),
  ...dados,
});

export const pagina = <T,>(itens: T[], total = itens.length, numero = 1) => ({
  itens,
  pagina: numero,
  porPagina: 10,
  total,
});
