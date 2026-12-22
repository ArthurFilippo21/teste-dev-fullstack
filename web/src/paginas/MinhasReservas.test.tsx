import { screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { abrir, reserva, sessao } from '../teste/ajuda';
import { servidor, url } from '../teste/servidor';

const cancelada = () => reserva({ status: 'CANCELADA', canceladaEm: '2026-12-02T00:00:00Z' });

it('mostra sessão, observatório, horário local e valor', async () => {
  servidor.use(http.get(url('/me/reservas'), () => HttpResponse.json([reserva()])));
  abrir('/minhas-reservas', 'ASTRONOMO');
  const cartao = within(await screen.findByRole('listitem'));
  expect(cartao.getByRole('heading', { name: 'Nebulosa de Órion' })).toBeVisible();
  expect(cartao.getByText('Observatório Serra Azul')).toBeVisible();
  expect(cartao.getByText('10/12/2035 22:00 → 11/12/2035 06:00')).toBeVisible();
  expect(cartao.getByText(/US\$\s160,00/)).toBeVisible();
});

it('só cancela depois da confirmação, sem envio duplicado', async () => {
  let pedidos = 0;
  servidor.use(
    http.get(url('/me/reservas'), () => HttpResponse.json([pedidos ? cancelada() : reserva()])),
    http.post(url('/reservas/r1/cancelar'), async () => {
      pedidos++;
      await delay(50);
      return HttpResponse.json(cancelada());
    }),
  );
  const usuario = abrir('/minhas-reservas', 'ASTRONOMO');

  await usuario.click(await screen.findByRole('button', { name: /^Cancelar reserva/ }));
  const dialogo = screen.getByRole('dialog');
  expect(dialogo).toHaveTextContent('Nebulosa de Órion');
  await usuario.click(within(dialogo).getByRole('button', { name: 'Voltar' }));
  expect(pedidos).toBe(0);

  await usuario.click(screen.getByRole('button', { name: /^Cancelar reserva/ }));
  await usuario.dblClick(within(screen.getByRole('dialog')).getByRole('button', { name: 'Sim, cancelar' }));

  expect(await screen.findByText('Cancelada')).toBeVisible();
  expect(pedidos).toBe(1);
  expect(await screen.findByRole('status')).toHaveFocus();
  expect(screen.getByRole('status')).toHaveTextContent('Reserva cancelada');
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Cancelar reserva/ })).not.toBeInTheDocument());
});

it('fechar e reabrir a confirmação não permite um segundo envio', async () => {
  servidor.use(
    http.get(url('/me/reservas'), () => HttpResponse.json([reserva()])),
    http.post(url('/reservas/r1/cancelar'), () => delay('infinite')),
  );
  const usuario = abrir('/minhas-reservas', 'ASTRONOMO');
  await usuario.click(await screen.findByRole('button', { name: /^Cancelar reserva/ }));
  await usuario.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
  await usuario.click(screen.getByRole('button', { name: 'Voltar' }));
  await usuario.click(screen.getByRole('button', { name: /^Cancelar reserva/ }));
  expect(screen.getByRole('button', { name: 'Cancelando…' })).toBeDisabled();
});

it('mostra a falha do cancelamento dentro da confirmação', async () => {
  servidor.use(
    http.get(url('/me/reservas'), () => HttpResponse.json([reserva()])),
    http.post(url('/reservas/r1/cancelar'), () => new HttpResponse(null, { status: 500 })),
  );
  const usuario = abrir('/minhas-reservas', 'ASTRONOMO');
  await usuario.click(await screen.findByRole('button', { name: /^Cancelar reserva/ }));
  await usuario.click(screen.getByRole('button', { name: 'Sim, cancelar' }));
  expect(await within(screen.getByRole('dialog')).findByRole('alert')).toHaveTextContent('Algo deu errado');
});

it('lista vazia explica o que fazer', async () => {
  servidor.use(http.get(url('/me/reservas'), () => HttpResponse.json([])));
  abrir('/minhas-reservas', 'ASTRONOMO');
  expect(await screen.findByText(/Você ainda não tem reservas/)).toBeVisible();
});

it('sessão encerrada não oferece cancelamento', async () => {
  const passada = sessao({ inicio: '2020-01-10T20:00:00Z', fim: '2020-01-11T02:00:00Z' });
  servidor.use(http.get(url('/me/reservas'), () => HttpResponse.json([reserva({ sessao: passada })])));
  abrir('/minhas-reservas', 'ASTRONOMO');
  expect(await screen.findByText('Encerrada')).toBeVisible();
  expect(screen.queryByRole('button', { name: /^Cancelar reserva/ })).not.toBeInTheDocument();
});
