import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import type { Sessao } from '../api';
import { abrir, pagina, reserva, sessao } from '../teste/ajuda';
import { servidor, url } from '../teste/servidor';

const listar = (...itens: Sessao[]) => http.get(url('/sessoes'), () => HttpResponse.json(pagina(itens)));
const botaoReservar = () => screen.findByRole('button', { name: /^Reservar/ });

it.each([
  ['SESSAO_LOTADA', 'Esta sessão acabou de lotar'],
  ['SOBREPOSICAO', 'Você já tem outra sessão nesse horário'],
])('reservar → 409 %s → vê a frase, e o botão volta a funcionar', async (codigo, frase) => {
  servidor.use(
    listar(sessao()),
    http.post(url('/sessoes/s1/reservas'), async () => {
      await delay(50);
      return HttpResponse.json({ codigo, mensagem: 'x' }, { status: 409 });
    }),
  );
  const usuario = abrir('/sessoes', 'ASTRONOMO');

  await usuario.click(await botaoReservar());

  expect(screen.getByRole('button', { name: /Reservando/ })).toBeDisabled();
  expect(await screen.findByRole('alert')).toHaveTextContent(frase);
  expect(screen.getByRole('alert')).toHaveFocus(); // o botão desabilitado perdeu o foco
  expect(screen.queryByText(codigo)).not.toBeInTheDocument();
  expect(await botaoReservar()).toBeEnabled();
});

it('depois de reservar, atualiza os lugares livres e mostra o valor', async () => {
  let reservada = false;
  servidor.use(
    http.get(url('/sessoes'), () =>
      HttpResponse.json(pagina([sessao(reservada ? { lugaresOcupados: 2, minhaReservaId: 'r1' } : {})])),
    ),
    http.post(url('/sessoes/s1/reservas'), () => {
      reservada = true;
      return HttpResponse.json(reserva(), { status: 201 });
    }),
  );
  const usuario = abrir('/sessoes', 'ASTRONOMO');
  expect(await screen.findByText('2 de 3 lugares livres')).toBeVisible();

  await usuario.click(await botaoReservar());

  expect(await screen.findByText('1 de 3 lugares livres')).toBeVisible();
  expect(screen.getByRole('status')).toHaveTextContent(/US\$\s160,00/);
  expect(screen.queryByRole('button', { name: /^Reservar/ })).not.toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveFocus(); // o botão sumiu: o teclado não pode ficar perdido
});

it('confirma a reserva mesmo que a atualização da lista falhe', async () => {
  let reservou = false;
  servidor.use(
    http.get(url('/sessoes'), () =>
      reservou ? new HttpResponse(null, { status: 400 }) : HttpResponse.json(pagina([sessao()])),
    ),
    http.post(url('/sessoes/s1/reservas'), () => {
      reservou = true;
      return HttpResponse.json(reserva(), { status: 201 });
    }),
  );
  const usuario = abrir('/sessoes', 'ASTRONOMO');
  await usuario.click(await botaoReservar());
  expect(await screen.findByRole('status')).toHaveTextContent('Reserva feita');
  expect(screen.queryByRole('button', { name: /^Reservar/ })).not.toBeInTheDocument();
});

it('mostra observatório, preço e o horário local do observatório', async () => {
  servidor.use(listar(sessao()));
  abrir('/sessoes', 'ASTRONOMO');
  const cartao = within(await screen.findByRole('listitem'));
  expect(cartao.getByText('Observatório Serra Azul')).toBeVisible();
  expect(cartao.getByText('10/12/2035 22:00 → 11/12/2035 06:00')).toBeVisible();
  expect(cartao.getByText(/US\$\s20,00/)).toBeVisible();
  expect(cartao.getByText(/US\$\s160,00/)).toBeVisible(); // o total, antes de reservar
});

it('agrupa pela noite de cada observatório, em ordem', async () => {
  const canary = { id: 'o2', nome: 'Observatório Ilha Vermelha', fuso: 'Atlantic/Canary' };
  servidor.use(
    listar(
      sessao({ id: 'a', inicio: '2035-01-20T12:30:00Z', fim: '2035-01-20T13:30:00Z', observatorio: canary }),
      sessao({ id: 'b', inicio: '2035-01-20T14:00:00Z', fim: '2035-01-20T15:00:00Z' }), // 09:00 em Nova York
    ),
  );
  abrir('/sessoes', 'ASTRONOMO');
  const noites = await screen.findAllByRole('heading', { name: /^Noite de/ });
  expect(noites.map((n) => n.textContent)).toEqual([
    'Noite de sexta-feira, 19 de janeiro',
    'Noite de sábado, 20 de janeiro',
  ]);
});

it('sessão lotada não oferece reserva', async () => {
  servidor.use(listar(sessao({ lugaresOcupados: 3 })));
  abrir('/sessoes', 'ASTRONOMO');
  expect(await screen.findByRole('button', { name: /Lotada/ })).toBeDisabled();
});

it('passa pelos estados carregando, erro com "Tentar de novo" e vazia', async () => {
  let falhar = true;
  servidor.use(
    http.get(url('/sessoes'), async () => {
      await delay(20);
      return falhar ? new HttpResponse(null, { status: 500 }) : HttpResponse.json(pagina([]));
    }),
  );
  const usuario = abrir('/sessoes', 'ASTRONOMO');

  expect(screen.getByText('Carregando…')).toBeVisible();
  const tentar = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 4000 });
  falhar = false;
  await usuario.click(tentar);
  expect(await screen.findByText('Nenhuma sessão nos próximos 7 dias.')).toBeVisible();
});

it('pagina os resultados dentro do mesmo período de 7 dias', async () => {
  const periodos = new Set<string>();
  servidor.use(
    http.get(url('/sessoes'), ({ request }) => {
      const query = new URL(request.url).searchParams;
      const n = Number(query.get('pagina'));
      const [de, ate] = [query.get('de')!, query.get('ate')!];
      periodos.add(`${de} ${ate}`);
      expect(Date.parse(ate) - Date.parse(de)).toBe(7 * 24 * 3_600_000);
      return HttpResponse.json(pagina([sessao({ id: `s${n}`, alvo: `Alvo ${n}` })], 11, n));
    }),
  );
  const usuario = abrir('/sessoes', 'ASTRONOMO');
  await screen.findByRole('heading', { name: 'Alvo 1' });
  expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();

  await usuario.click(screen.getByRole('button', { name: 'Próxima' }));

  expect(await screen.findByRole('heading', { name: 'Alvo 2' })).toBeVisible();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Próxima' })).toBeDisabled());
  expect(periodos.size).toBe(1); // se mudasse entre as páginas, alguma sessão seria pulada
});
