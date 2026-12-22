import { encerrarSessao, lerSessao } from './sessaoUsuario';

export type Papel = 'ORGANIZADOR' | 'ASTRONOMO';
export type Observatorio = { id: string; nome: string; fuso: string };

export type Sessao = {
  id: string;
  alvo: string;
  inicio: string;
  fim: string;
  lugares: number;
  lugaresOcupados: number;
  precoHoraCentavos: number;
  valorCentavos: number;
  observatorio: Observatorio;
  minhaReservaId: string | null;
};

export type Reserva = {
  id: string;
  status: 'ATIVA' | 'CANCELADA';
  valorCentavos: number;
  criadaEm: string;
  canceladaEm: string | null;
  sessao: Pick<Sessao, 'id' | 'alvo' | 'inicio' | 'fim'> & { observatorio: Omit<Observatorio, 'id'> };
};

export type ReservaDaSessao = Reserva & { astronomo: { nome: string; email: string } };
export type Pagina<T> = { itens: T[]; pagina: number; porPagina: number; total: number };

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
    readonly campos: Record<string, string> = {},
  ) {
    super(mensagem);
  }
}

export async function api<T>(caminho: string, opcoes: { method?: 'POST'; corpo?: unknown } = {}): Promise<T> {
  const token = lerSessao()?.token;
  let res: Response;
  try {
    res = await fetch(import.meta.env.VITE_API_URL + caminho, {
      method: opcoes.method,
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        ...(opcoes.corpo !== undefined && { 'Content-Type': 'application/json' }),
      },
      body: opcoes.corpo === undefined ? undefined : JSON.stringify(opcoes.corpo),
    });
  } catch {
    throw new ErroApi(0, 'SEM_CONEXAO', 'Não foi possível falar com o servidor');
  }

  const corpo = await res.json().catch(() => null);
  if (res.ok) return corpo as T;
  // Token vencido ou inválido: volta para o login. Só se ainda for o mesmo token do envio.
  if (res.status === 401 && token && lerSessao()?.token === token) encerrarSessao();
  throw new ErroApi(res.status, corpo?.codigo ?? 'ERRO', corpo?.mensagem ?? 'Erro inesperado', corpo?.campos);
}
