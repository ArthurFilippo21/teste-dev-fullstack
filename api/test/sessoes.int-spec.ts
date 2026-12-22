import { randomUUID } from 'node:crypto';
import { Api, subirApi } from './ajuda';

let api: Api;
let organizador: string;
beforeAll(async () => void (api = await subirApi()));
afterAll(() => api.app.close());
beforeEach(async () => {
  await api.limpar();
  organizador = (await api.criarUsuario('ORGANIZADOR')).auth;
});

const criar = (corpo: object) => api.http().post('/sessoes').set('Authorization', organizador).send(corpo);
const listar = (query: object, auth = organizador) =>
  api.http().get('/sessoes').query(query).set('Authorization', auth);

describe('POST /sessoes', () => {
  let valida: Record<string, unknown>;
  beforeEach(async () => {
    valida = {
      observatorioId: (await api.criarObservatorio('America/New_York')).id,
      alvo: 'Nebulosa de Órion',
      inicioLocal: '2027-03-13T22:00',
      fimLocal: '2027-03-14T06:00',
      lugares: 3,
      precoHoraCentavos: 2000,
    };
  });

  it('interpreta o horário no fuso do observatório, inclusive na virada do horário de verão', async () => {
    const { body } = await criar(valida).expect(201);
    expect(body).toMatchObject({
      inicio: '2027-03-14T03:00:00.000Z', // UTC-5
      fim: '2027-03-14T10:00:00.000Z', // UTC-4: 7 horas reais
      lugaresOcupados: 0,
      valorCentavos: 14000, // o total que a pessoa vê antes de reservar
    });
  });

  it.each([
    ['fim igual ao início', { fimLocal: '2027-03-13T22:00' }, 'fimLocal'],
    ['fim antes do início', { fimLocal: '2027-03-13T21:00' }, 'fimLocal'],
    ['duração maior que 24 h', { fimLocal: '2027-03-20T06:00' }, 'fimLocal'],
    ['horário que não existe', { fimLocal: '2027-03-14T02:30' }, 'fimLocal'],
    ['data que não existe', { inicioLocal: '2027-02-30T22:00' }, 'inicioLocal'],
    ['data com fuso', { inicioLocal: '2027-03-13T22:00Z' }, 'inicioLocal'],
    ['zero lugar', { lugares: 0 }, 'lugares'],
    ['lugares fracionados', { lugares: 1.5 }, 'lugares'],
    ['lugares demais', { lugares: 3_000_000_000 }, 'lugares'],
    ['preço zero', { precoHoraCentavos: 0 }, 'precoHoraCentavos'],
    ['preço enorme', { precoHoraCentavos: 3_000_000_000 }, 'precoHoraCentavos'],
    ['alvo em branco', { alvo: '   ' }, 'alvo'],
    ['alvo com byte nulo', { alvo: 'a\u0000b' }, 'alvo'],
    ['alvo com Unicode inválido', { alvo: '\ud800' }, 'alvo'],
    ['observatório inexistente', { observatorioId: randomUUID() }, 'observatorioId'],
    ['campo desconhecido', { astronomoId: randomUUID() }, 'astronomoId'],
  ])('recusa %s apontando o campo', async (_nome, mudanca, campo) => {
    const res = await criar({ ...valida, ...mudanca }).expect(400);
    expect(res.body.codigo).toBe('VALIDACAO');
    expect(Object.keys(res.body.campos)).toEqual([campo]);
  });
});

describe('constraints do banco, sem passar pela validação da API', () => {
  it.each([
    ['sessoes_fim_depois_inicio', '2035-01-10T20:00:00Z', {}],
    ['sessoes_lugares_min', '2035-01-10T22:00:00Z', { lugares: 0 }],
    ['sessoes_preco_positivo', '2035-01-10T22:00:00Z', { precoHoraCentavos: 0 }],
  ])('%s', async (constraint, fim, dados) => {
    await expect(api.criarSessao('2035-01-10T20:00:00Z', fim, dados)).rejects.toThrow(constraint);
  });

  it('a reserva guarda o mesmo horário da sessão', async () => {
    const { id: astronomoId } = await api.criarUsuario();
    const { id: sessaoId, inicio } = await api.criarSessao('2035-01-10T20:00:00Z', '2035-01-10T22:00:00Z');
    const outroFim = new Date('2035-01-10T21:00:00Z');
    await expect(
      api.prisma.reserva.create({ data: { sessaoId, astronomoId, inicio, fim: outroFim, valorCentavos: 1 } }),
    ).rejects.toThrow('reservas_sessao_id_inicio_fim_fkey');
  });
});

describe('GET /sessoes', () => {
  const PERIODO = { de: '2035-01-10T00:00:00Z', ate: '2035-01-11T00:00:00Z' };

  it('filtra pelo período, ordena pelo início e pagina sem repetir', async () => {
    const { id: observatorioId } = await api.criarObservatorio();
    await api.criarSessao('2035-01-09T23:59:00Z', '2035-01-10T03:00:00Z', { observatorioId });
    await api.criarSessao('2035-01-11T00:00:00Z', '2035-01-11T03:00:00Z', { observatorioId });
    // Todas com o mesmo início: só o desempate por id mantém a paginação estável.
    for (let i = 0; i < 12; i++) {
      await api.criarSessao('2035-01-10T12:00:00Z', '2035-01-10T15:00:00Z', { observatorioId });
    }
    const cedo = await api.criarSessao('2035-01-10T00:00:00Z', '2035-01-10T03:00:00Z', { observatorioId });

    const p1 = (await listar(PERIODO).expect(200)).body;
    const p2 = (await listar({ ...PERIODO, pagina: 2 }).expect(200)).body;

    expect(p1).toMatchObject({ pagina: 1, porPagina: 10, total: 13 });
    expect(p1.itens[0].id).toBe(cedo.id);
    expect([p1.itens.length, p2.itens.length]).toEqual([10, 3]);
    expect(new Set([...p1.itens, ...p2.itens].map((s) => s.id)).size).toBe(13);
  });

  it('aceita a URL do enunciado: datas simples, com o dia final incluído, ou valores vazios', async () => {
    const primeiro = await api.criarSessao('2035-01-10T00:00:00Z', '2035-01-10T03:00:00Z');
    const ultimo = await api.criarSessao('2035-01-12T23:59:00Z', '2035-01-13T03:00:00Z');
    await api.criarSessao('2035-01-13T00:00:00Z', '2035-01-13T03:00:00Z');

    const { body } = await listar({ de: '2035-01-10', ate: '2035-01-12', pagina: 1 }).expect(200);
    expect(body.itens.map((s: { id: string }) => s.id)).toEqual([primeiro.id, ultimo.id]);

    const vazia = await api.http().get('/sessoes?de=&ate=&pagina=').set('Authorization', organizador).expect(200);
    expect(vazia.body).toMatchObject({ pagina: 1, total: 0 });
  });

  it('conta só reservas ativas e indica a do próprio astrônomo', async () => {
    const [a, b] = [await api.criarUsuario(), await api.criarUsuario()];
    const sessao = await api.criarSessao('2035-01-10T12:00:00Z', '2035-01-10T15:00:00Z', { lugares: 4 });
    const reservar = (auth: string) =>
      api.http().post(`/sessoes/${sessao.id}/reservas`).set('Authorization', auth).expect(201);
    const { body: daA } = await reservar(a.auth);
    const { body: daB } = await reservar(b.auth);
    await api.http().post(`/reservas/${daB.id}/cancelar`).set('Authorization', b.auth).expect(200);

    const [vistaPorA] = (await listar(PERIODO, a.auth)).body.itens;
    const [vistaPorB] = (await listar(PERIODO, b.auth)).body.itens;
    expect(vistaPorA).toMatchObject({ lugares: 4, lugaresOcupados: 1, minhaReservaId: daA.id });
    expect(vistaPorB).toMatchObject({ lugaresOcupados: 1, minhaReservaId: null });
  });

  it.each([
    ['pagina', { pagina: 0 }],
    ['pagina', { pagina: 'abc' }],
    ['de', { de: 'ontem' }],
    ['de', { de: '2035-01-10T00:00:00+99:99' }],
    ['ate', { ate: '2035-02-30' }],
    ['de', { de: '2027-02-30T00:00:00Z' }],
    ['ate', { de: PERIODO.ate, ate: PERIODO.de }],
  ])('recusa %s inválido: %j', async (campo, query) => {
    const res = await listar(query).expect(400);
    expect(Object.keys(res.body.campos)).toEqual([campo]);
  });
});
