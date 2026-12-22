import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { abrir, pagina } from './teste/ajuda';
import { servidor, url } from './teste/servidor';

const semSessoes = http.get(url('/sessoes'), () => HttpResponse.json(pagina([])));

it('astrônomo que abre /painel pela URL cai nas sessões', async () => {
  servidor.use(semSessoes);
  abrir('/painel', 'ASTRONOMO');
  expect(await screen.findByRole('heading', { name: 'Sessões' })).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Painel do organizador' })).not.toBeInTheDocument();
});

it('sem login, qualquer rota leva ao login', async () => {
  abrir('/minhas-reservas');
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeVisible();
});

it('token vencido leva ao login', async () => {
  servidor.use(http.get(url('/sessoes'), () => HttpResponse.json({ codigo: 'NAO_AUTENTICADO' }, { status: 401 })));
  abrir('/sessoes', 'ASTRONOMO');
  expect(await screen.findByRole('button', { name: 'Entrar' })).toBeVisible();
});

it('login mostra erro claro e, com a senha certa, entra', async () => {
  servidor.use(
    semSessoes,
    http.post(url('/auth/login'), async ({ request }) => {
      const { senha } = (await request.json()) as { senha: string };
      return senha === 'certa'
        ? HttpResponse.json({ token: 't', usuario: { id: 'u1', nome: 'Ana', papel: 'ASTRONOMO' } })
        : HttpResponse.json({ codigo: 'CREDENCIAIS_INVALIDAS' }, { status: 401 });
    }),
  );
  const usuario = abrir('/login');
  await usuario.type(screen.getByLabelText('E-mail'), 'ana@teste.dev');
  await usuario.type(screen.getByLabelText('Senha'), 'errada{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos');

  await usuario.clear(screen.getByLabelText('Senha'));
  await usuario.type(screen.getByLabelText('Senha'), 'certa{Enter}');
  expect(await screen.findByRole('heading', { name: 'Sessões' })).toBeVisible();
});
