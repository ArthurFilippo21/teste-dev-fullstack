import { randomUUID } from 'node:crypto';
import { Api, subirApi } from './ajuda';

let api: Api;
beforeAll(async () => void (api = await subirApi()));
afterAll(() => api.app.close());
beforeEach(() => api.limpar());

const post = (url: string, auth: string) => api.http().post(url).set('Authorization', auth);
const get = (url: string, auth: string) => api.http().get(url).set('Authorization', auth);
const reservar = (sessaoId: string, auth: string) => post(`/sessoes/${sessaoId}/reservas`, auth);

describe('reservar', () => {
  it('grava o valor calculado e devolve sessão e observatório', async () => {
    const { auth } = await api.criarUsuario();
    const observatorio = await api.criarObservatorio('Atlantic/Canary');
    const sessao = await api.criarSessao('2035-12-15T20:00:00Z', '2035-12-16T03:30:00Z', {
      observatorioId: observatorio.id,
      precoHoraCentavos: 2345,
    });

    const { body } = await reservar(sessao.id, auth).expect(201);

    expect(body).toMatchObject({
      status: 'ATIVA',
      valorCentavos: 17588,
      sessao: { id: sessao.id, inicio: '2035-12-15T20:00:00.000Z', observatorio: { fuso: 'Atlantic/Canary' } },
    });
  });

  it('permite sessões encostadas e recusa as sobrepostas', async () => {
    const { auth } = await api.criarUsuario();
    const primeira = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z');
    const encostada = await api.criarSessao('2035-01-11T02:00:00Z', '2035-01-11T05:00:00Z');
    const sobreposta = await api.criarSessao('2035-01-11T01:59:00Z', '2035-01-11T03:00:00Z');

    await reservar(primeira.id, auth).expect(201);
    await reservar(encostada.id, auth).expect(201);
    const res = await reservar(sobreposta.id, auth).expect(409);
    expect(res.body.codigo).toBe('SOBREPOSICAO');
  });

  it('cancelar libera o lugar e o horário', async () => {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares: 1 });
    const { body: reserva } = await reservar(sessao.id, a.auth).expect(201);
    await reservar(sessao.id, b.auth).expect(409);

    const { body: cancelada } = await post(`/reservas/${reserva.id}/cancelar`, a.auth).expect(200);
    expect(cancelada).toMatchObject({ status: 'CANCELADA', canceladaEm: expect.any(String) });
    const { body: deNovo } = await post(`/reservas/${reserva.id}/cancelar`, a.auth).expect(200);
    expect(deNovo).toEqual(cancelada);

    await reservar(sessao.id, a.auth).expect(201);
  });

  it('sessão que não existe devolve 404 e id malformado, 400', async () => {
    const { auth } = await api.criarUsuario();
    await reservar(randomUUID(), auth).expect(404);
    const res = await reservar('123', auth).expect(400);
    expect(res.body.campos).toEqual({ id: 'Id inválido' });
  });
});

describe('sessão encerrada', () => {
  const ONTEM = ['2020-01-10T20:00:00Z', '2020-01-11T02:00:00Z'] as const;

  it('não aceita reserva', async () => {
    const { auth } = await api.criarUsuario();
    const sessao = await api.criarSessao(...ONTEM);
    const res = await reservar(sessao.id, auth).expect(409);
    expect(res.body.codigo).toBe('SESSAO_ENCERRADA');
  });

  it('não aceita cancelamento, nem do organizador, e a reserva continua ativa', async () => {
    const [dono, outro] = [await api.criarUsuario(), await api.criarUsuario()];
    const organizador = await api.criarUsuario('ORGANIZADOR');
    const { id: sessaoId, inicio, fim } = await api.criarSessao(...ONTEM);
    const { id } = await api.prisma.reserva.create({
      data: { sessaoId, inicio, fim, astronomoId: dono.id, valorCentavos: 100 },
    });

    for (const { auth } of [dono, organizador]) {
      const res = await post(`/reservas/${id}/cancelar`, auth).expect(409);
      expect(res.body.codigo).toBe('SESSAO_ENCERRADA');
    }
    await post(`/reservas/${id}/cancelar`, outro.auth).expect(404);
    expect((await get(`/reservas/${id}`, dono.auth)).body.status).toBe('ATIVA');
  });
});

it('sessão em andamento ainda aceita reserva e cancelamento', async () => {
  const { auth } = await api.criarUsuario();
  const daquiA = (horas: number) => new Date(Date.now() + horas * 3_600_000).toISOString();
  const sessao = await api.criarSessao(daquiA(-1), daquiA(1));
  const { body } = await reservar(sessao.id, auth).expect(201);
  await post(`/reservas/${body.id}/cancelar`, auth).expect(200);
});

describe('permissões', () => {
  async function reservaDeOutro() {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z');
    const { body: reserva } = await reservar(sessao.id, b.auth).expect(201);
    return { a, b, sessao, reserva };
  }

  it('astrônomo A recebe 404 ao ver ou cancelar a reserva de B, que continua ativa', async () => {
    const { a, b, reserva } = await reservaDeOutro();

    const ver = await get(`/reservas/${reserva.id}`, a.auth).expect(404);
    const cancelar = await post(`/reservas/${reserva.id}/cancelar`, a.auth).expect(404);
    const inexistente = await get(`/reservas/${randomUUID()}`, a.auth).expect(404);

    expect(ver.body).toEqual(inexistente.body); // não revela que a reserva existe
    expect(cancelar.body).toEqual(inexistente.body);
    const { body } = await get(`/reservas/${reserva.id}`, b.auth).expect(200);
    expect(body.status).toBe('ATIVA');
  });

  it('GET /me/reservas só traz as próprias', async () => {
    const { a, b, reserva } = await reservaDeOutro();
    expect((await get('/me/reservas', a.auth).expect(200)).body).toEqual([]);
    expect((await get('/me/reservas', b.auth).expect(200)).body).toMatchObject([{ id: reserva.id }]);
  });

  it('organizador vê e cancela qualquer reserva, mas não reserva', async () => {
    const { b, sessao, reserva } = await reservaDeOutro();
    const { auth } = await api.criarUsuario('ORGANIZADOR');

    const detalhe = await get(`/reservas/${reserva.id}`, auth).expect(200);
    expect(detalhe.body.astronomo).toEqual({ nome: expect.any(String), email: b.email });
    const { body } = await get(`/sessoes/${sessao.id}/reservas`, auth).expect(200);
    expect(body).toMatchObject([{ id: reserva.id, astronomo: { email: b.email } }]);
    await post(`/reservas/${reserva.id}/cancelar`, auth).expect(200);
    await reservar(sessao.id, auth).expect(403);
  });

  it('astrônomo não cria sessão nem lista as reservas de uma sessão', async () => {
    const { a, sessao } = await reservaDeOutro();
    const res = await post('/sessoes', a.auth).send({}).expect(403);
    expect(res.body.codigo).toBe('SEM_PERMISSAO');
    await get(`/sessoes/${sessao.id}/reservas`, a.auth).expect(403);
  });

  it('sem token, com token adulterado ou de usuário apagado: 401', async () => {
    const { auth } = await api.criarUsuario();
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z');

    const res = await api.http().get('/sessoes').expect(401);
    expect(res.body.codigo).toBe('NAO_AUTENTICADO');
    await get('/me/reservas', `${auth}x`).expect(401);
    await api.prisma.usuario.deleteMany();
    await reservar(sessao.id, auth).expect(401);
  });
});
