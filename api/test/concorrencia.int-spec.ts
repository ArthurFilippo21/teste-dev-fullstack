import { Api, subirApi } from './ajuda';

let api: Api;
beforeAll(async () => void (api = await subirApi()));
afterAll(() => api.app.close());
beforeEach(() => api.limpar());

const reservar = (sessaoId: string, auth: string) =>
  api.http().post(`/sessoes/${sessaoId}/reservas`).set('Authorization', auth);

/** Dispara tudo ao mesmo tempo e devolve os status ordenados e os códigos de erro. */
async function disputar(pedidos: ReturnType<typeof reservar>[]) {
  const respostas = await Promise.all(pedidos);
  return {
    status: respostas.map((r) => r.status).sort(),
    codigos: respostas.filter((r) => r.status !== 201).map((r) => r.body.codigo),
  };
}

const ativas = () => api.prisma.reserva.count({ where: { status: 'ATIVA' } });

// Uma corrida pode passar por sorte: repetir dá mais chance de o defeito aparecer.
const RODADAS = [1, 2, 3, 4, 5];

describe('reservas simultâneas', () => {
  it.each(RODADAS)('mesmo astrônomo em duas sessões sobrepostas: uma 201 e uma 409 (rodada %i)', async () => {
    const { auth } = await api.criarUsuario();
    const a = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z');
    const b = await api.criarSessao('2035-01-11T01:00:00Z', '2035-01-11T05:00:00Z');

    const { status, codigos } = await disputar([reservar(a.id, auth), reservar(b.id, auth)]);

    expect(status).toEqual([201, 409]);
    expect(codigos).toEqual(['SOBREPOSICAO']);
    expect(await ativas()).toBe(1);
  });

  // Sem o lock do astrônomo, estes INSERTs podem terminar em deadlock (500), mas só às vezes.
  // Quem acusa a falta do lock com segurança é o clique duplo em sessão de 1 lugar, mais abaixo.
  it('mesmo astrônomo em oito sessões sobrepostas: uma 201 e sete 409', async () => {
    const { auth } = await api.criarUsuario();
    const sessoes = await Promise.all(
      Array.from({ length: 8 }, () => api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z')),
    );

    const { status, codigos } = await disputar(sessoes.map(({ id }) => reservar(id, auth)));

    expect(status).toEqual([201, ...Array(7).fill(409)]);
    expect(codigos).toEqual(Array(7).fill('SOBREPOSICAO'));
  });

  it.each(RODADAS)('dois astrônomos no último lugar: uma 201 e uma 409 (rodada %i)', async () => {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares: 1 });

    const { status, codigos } = await disputar([reservar(sessao.id, a.auth), reservar(sessao.id, b.auth)]);

    expect(status).toEqual([201, 409]);
    expect(codigos).toEqual(['SESSAO_LOTADA']);
    expect(await ativas()).toBe(1);
  });

  it('dez astrônomos para três lugares: exatamente três reservas', async () => {
    const astronomos = await Promise.all(Array.from({ length: 10 }, () => api.criarUsuario()));
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares: 3 });

    const { status, codigos } = await disputar(astronomos.map(({ auth }) => reservar(sessao.id, auth)));

    expect(status.filter((s) => s === 201)).toHaveLength(3);
    expect(codigos).toEqual(Array(7).fill('SESSAO_LOTADA'));
    expect(await ativas()).toBe(3);
  });

  it.each([1, 5])('clique duplo em sessão de %i lugar(es): uma 201 e uma SOBREPOSICAO', async (lugares) => {
    const { auth } = await api.criarUsuario();
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares });

    const { status, codigos } = await disputar([reservar(sessao.id, auth), reservar(sessao.id, auth)]);

    expect(status).toEqual([201, 409]);
    expect(codigos).toEqual(['SOBREPOSICAO']);
  });

  it('o banco segura a lotação mesmo quando a gravação não passa pela API', async () => {
    const pessoas = await Promise.all(Array.from({ length: 6 }, () => api.criarUsuario()));
    const { id: sessaoId, inicio, fim } = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', {
      lugares: 2,
    });
    const gravacoes = await Promise.allSettled(
      pessoas.map(({ id: astronomoId }) =>
        api.prisma.reserva.create({ data: { sessaoId, astronomoId, inicio, fim, valorCentavos: 1 } }),
      ),
    );

    const recusadas = gravacoes.filter((g) => g.status === 'rejected');
    expect(recusadas).toHaveLength(4);
    recusadas.forEach((g) => expect(String(g.reason)).toContain('reservas_lotacao'));
    expect(await ativas()).toBe(2);
  });

  it('reativar uma reserva cancelada também respeita a lotação', async () => {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares: 1 });
    const { body: daA } = await reservar(sessao.id, a.auth).expect(201);
    await api.http().post(`/reservas/${daA.id}/cancelar`).set('Authorization', a.auth).expect(200);
    await reservar(sessao.id, b.auth).expect(201);

    await expect(
      api.prisma.reserva.update({ where: { id: daA.id }, data: { status: 'ATIVA' } }),
    ).rejects.toThrow('reservas_lotacao');
  });

  it.each(RODADAS)('cancelar e reservar o último lugar ao mesmo tempo nunca passa da lotação (rodada %i)', async () => {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-11T02:00:00Z', { lugares: 1 });
    const { body: daA } = await reservar(sessao.id, a.auth).expect(201);

    const [cancelar, nova] = await Promise.all([
      api.http().post(`/reservas/${daA.id}/cancelar`).set('Authorization', a.auth),
      reservar(sessao.id, b.auth),
    ]);

    expect(cancelar.status).toBe(200);
    expect([201, 409]).toContain(nova.status); // depende de quem chega primeiro; as duas respostas são certas
    expect(await ativas()).toBe(nova.status === 201 ? 1 : 0);
  });
});
