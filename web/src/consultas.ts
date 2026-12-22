import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type Observatorio, type Pagina, type Reserva, type ReservaDaSessao, type Sessao } from './api';

export function useSessoes(filtro: { pagina: number; de?: string; ate?: string }) {
  const query = new URLSearchParams({ pagina: String(filtro.pagina) });
  if (filtro.de) query.set('de', filtro.de);
  if (filtro.ate) query.set('ate', filtro.ate);
  return useQuery({
    queryKey: ['sessoes', filtro],
    queryFn: () => api<Pagina<Sessao>>(`/sessoes?${query}`),
    placeholderData: keepPreviousData,
  });
}

export const useMinhasReservas = () =>
  useQuery({ queryKey: ['minhas-reservas'], queryFn: () => api<Reserva[]>('/me/reservas') });

export const useReservasDaSessao = (sessaoId: string) =>
  useQuery({
    queryKey: ['reservas-da-sessao', sessaoId],
    queryFn: () => api<ReservaDaSessao[]>(`/sessoes/${sessaoId}/reservas`),
  });

export const useObservatorios = () =>
  useQuery({ queryKey: ['observatorios'], queryFn: () => api<Observatorio[]>('/observatorios') });

/**
 * Toda escrita muda lugares ou reservas, então atualiza as listas ao terminar.
 * No sucesso espera a atualização, para o botão não reabilitar sobre dados velhos;
 * no erro não espera, para a mensagem aparecer na hora.
 */
function useEscrita<Entrada, Saida>(mutationFn: (entrada: Entrada) => Promise<Saida>) {
  const cliente = useQueryClient();
  const atualizar = () =>
    Promise.all(
      ['sessoes', 'minhas-reservas', 'reservas-da-sessao'].map((chave) =>
        cliente.invalidateQueries({ queryKey: [chave] }),
      ),
    );
  return useMutation({ mutationFn, onSuccess: atualizar, onError: () => void atualizar() });
}

export const useReservar = () =>
  useEscrita((sessaoId: string) => api<Reserva>(`/sessoes/${sessaoId}/reservas`, { method: 'POST' }));

export const useCancelar = () =>
  useEscrita((reservaId: string) => api<Reserva>(`/reservas/${reservaId}/cancelar`, { method: 'POST' }));

export type NovaSessao = {
  observatorioId: string;
  alvo: string;
  inicioLocal: string;
  fimLocal: string;
  lugares: number;
  precoHoraCentavos: number;
};

export const useCriarSessao = () =>
  useEscrita((corpo: NovaSessao) => api<Sessao>('/sessoes', { method: 'POST', corpo }));
