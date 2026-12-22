import { screen } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { abrir, pagina, reserva } from './teste/ajuda';
import { servidor, url } from './teste/servidor';

const semSessoes = http.get(url('/sessoes'), () => HttpResponse.json(pagina([])));

it('astrônomo que abre /painel pela URL cai nas sessões', async () => {
  servidor.use(semSessoes);
  abrir('/painel', 'ASTRONOMO');
  expect(await screen.findByRole('heading', { name: 'Próximas noites' })).toBeVisible();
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
  expect(await screen.findByRole('heading', { name: 'Próximas noites' })).toBeVisible();
});

it('erro de validação mostra o motivo, não uma frase genérica', async () => {
  servidor.use(
    http.post(url('/auth/login'), () =>
      HttpResponse.json({ codigo: 'VALIDACAO', campos: { email: 'Informe um e-mail válido' } }, { status: 400 }),
    ),
  );
  const usuario = abrir('/login');
  await usuario.type(screen.getByLabelText('E-mail'), 'ana@teste');
  await usuario.type(screen.getByLabelText('Senha'), 'x{Enter}');
  expect(await screen.findByRole('alert')).toHaveTextContent('Informe um e-mail válido');
});

it('quem entra depois não vê os dados de quem saiu', async () => {
  let dono = 'Ana';
  servidor.use(
    http.get(url('/me/reservas'), async () => {
      if (dono === 'Ana') return HttpResponse.json([reserva()]);
      await delay('infinite'); // o que aparecer agora só pode ter vindo do cache
    }),
    http.post(url('/auth/login'), () =>
      HttpResponse.json({ token: 't2', usuario: { id: 'u2', nome: 'Bia', papel: 'ASTRONOMO' } }),
    ),
    semSessoes,
  );
  const usuario = abrir('/minhas-reservas', 'ASTRONOMO');
  await screen.findByRole('heading', { name: 'Nebulosa de Órion' });

  dono = 'Bia';
  await usuario.click(screen.getByRole('button', { name: 'Sair' }));
  await usuario.type(await screen.findByLabelText('E-mail'), 'bia@teste.dev');
  await usuario.type(screen.getByLabelText('Senha'), 'x{Enter}');
  await usuario.click(await screen.findByRole('link', { name: 'Minhas reservas' }));

  expect(await screen.findByText('Carregando…')).toBeVisible();
  expect(screen.queryByRole('heading', { name: 'Nebulosa de Órion' })).not.toBeInTheDocument();
});
