import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { abrir, pagina, reserva, sessao } from '../teste/ajuda';
import { servidor, url } from '../teste/servidor';

const enviados: unknown[] = [];
let resposta: () => Response;

beforeEach(() => {
  enviados.length = 0;
  resposta = () => HttpResponse.json(sessao(), { status: 201 });
  servidor.use(
    http.get(url('/observatorios'), () => HttpResponse.json([sessao().observatorio])),
    http.get(url('/sessoes'), () => HttpResponse.json(pagina([sessao()]))),
    http.post(url('/sessoes'), async ({ request }) => {
      enviados.push(await request.json());
      await delay(50);
      return resposta();
    }),
  );
});

async function preencher(usuario: UserEvent, fim = '2026-12-11T06:00') {
  await screen.findByRole('option', { name: 'Observatório Serra Azul' });
  await usuario.selectOptions(screen.getByLabelText('Observatório'), 'o1');
  await usuario.type(screen.getByLabelText('Alvo'), 'Nebulosa de Órion');
  fireEvent.change(screen.getByLabelText('Início'), { target: { value: '2026-12-10T22:00' } });
  fireEvent.change(screen.getByLabelText('Fim'), { target: { value: fim } });
  await usuario.type(screen.getByLabelText('Lugares'), '3');
  await usuario.type(screen.getByLabelText('Preço por hora (US$)'), '23,45');
}
const criar = (usuario: UserEvent) => usuario.click(screen.getByRole('button', { name: 'Criar sessão' }));

it('envia o horário local como digitado e o preço em centavos', async () => {
  const usuario = abrir('/painel', 'ORGANIZADOR');
  await preencher(usuario);
  expect(screen.getByLabelText('Início')).toHaveAccessibleDescription(/America\/New_York/);
  await criar(usuario);

  expect(await screen.findByRole('status')).toHaveTextContent('Sessão criada');
  expect(enviados).toEqual([
    {
      observatorioId: 'o1',
      alvo: 'Nebulosa de Órion',
      inicioLocal: '2026-12-10T22:00',
      fimLocal: '2026-12-11T06:00',
      lugares: 3,
      precoHoraCentavos: 2345,
    },
  ]);
});

it('clique duplo em "Criar sessão" envia uma vez só', async () => {
  const usuario = abrir('/painel', 'ORGANIZADOR');
  await preencher(usuario);
  await usuario.dblClick(screen.getByRole('button', { name: 'Criar sessão' }));
  await screen.findByRole('status');
  expect(enviados).toHaveLength(1);
});

it('valida no navegador, com cada erro ligado ao seu campo, sem chamar a API', async () => {
  const usuario = abrir('/painel', 'ORGANIZADOR');
  await criar(usuario);
  expect(await screen.findByText('Escolha um observatório')).toBeVisible();
  expect(screen.getByLabelText('Alvo')).toHaveAccessibleDescription('Informe o alvo');
  expect(screen.getByLabelText('Lugares')).toBeInvalid();

  await preencher(usuario, '2026-12-10T21:00');
  await criar(usuario);
  expect(screen.getByLabelText('Fim')).toHaveAccessibleDescription(/O fim precisa ser depois do início/);
  expect(enviados).toEqual([]);
});

it('liga o erro da API ao campo certo', async () => {
  resposta = () =>
    HttpResponse.json(
      { codigo: 'VALIDACAO', mensagem: 'x', campos: { fimLocal: 'Esse horário não existe no fuso do observatório' } },
      { status: 400 },
    );
  const usuario = abrir('/painel', 'ORGANIZADOR');
  await preencher(usuario);
  await criar(usuario);
  await screen.findByText('Esse horário não existe no fuso do observatório');
  expect(screen.getByLabelText('Fim')).toHaveAccessibleDescription(/Esse horário não existe/);
  expect(screen.getByLabelText('Fim')).toBeInvalid();
});

it('mostra as reservas de uma sessão e cancela qualquer uma', async () => {
  let cancelada = false;
  const daAna = () => ({
    ...reserva({ status: cancelada ? 'CANCELADA' : 'ATIVA' }),
    astronomo: { nome: 'Ana Astrônoma', email: 'ana@teste.dev' },
  });
  servidor.use(
    http.get(url('/sessoes/s1/reservas'), () => HttpResponse.json([daAna()])),
    http.post(url('/reservas/r1/cancelar'), () => {
      cancelada = true;
      return HttpResponse.json(daAna());
    }),
  );
  const usuario = abrir('/painel', 'ORGANIZADOR');

  await usuario.click(await screen.findByRole('button', { name: /^Ver reservas/ }));
  expect(await screen.findByText('Ana Astrônoma')).toBeVisible();
  await usuario.click(screen.getByRole('button', { name: /^Cancelar reserva/ }));
  await usuario.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sim, cancelar' }));
  expect(await screen.findByText('Cancelada')).toBeVisible();
});

it('ano ainda incompleto no filtro não consulta a API nem mostra erro', async () => {
  const consultas: string[] = [];
  servidor.use(
    http.get(url('/sessoes'), ({ request }) => {
      consultas.push(new URL(request.url).searchParams.get('de')!);
      return HttpResponse.json(pagina([sessao()]));
    }),
  );
  abrir('/painel', 'ORGANIZADOR');
  await screen.findByRole('button', { name: /^Ver reservas/ });
  fireEvent.change(screen.getByLabelText('De'), { target: { value: '0002-12-01' } });
  fireEvent.change(screen.getByLabelText('De'), { target: { value: '2025-12-01' } });
  await waitFor(() => expect(consultas.at(-1)).toContain('2025-12-01'));
  expect(consultas.some((de) => de.startsWith('0002'))).toBe(false);
});

it('uma nova tentativa apaga o "Sessão criada" anterior', async () => {
  const usuario = abrir('/painel', 'ORGANIZADOR');
  await preencher(usuario);
  await criar(usuario);
  await screen.findByRole('status');
  await criar(usuario); // o formulário foi limpo: agora é inválido
  await screen.findByText('Informe o alvo');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
