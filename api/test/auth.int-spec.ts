import { Api, SENHA, subirApi } from './ajuda';

let api: Api;
beforeAll(async () => void (api = await subirApi()));
afterAll(() => api.app.close());
beforeEach(() => api.limpar());

const login = (corpo: object) => api.http().post('/auth/login').send(corpo);

describe('POST /auth/login', () => {
  it('devolve token e usuário, sem a senha, e ignora maiúsculas no e-mail', async () => {
    const { id, email } = await api.criarUsuario('ORGANIZADOR');
    const res = await login({ email: email.toUpperCase(), senha: SENHA }).expect(200);
    expect(res.body).toEqual({
      token: expect.any(String),
      usuario: { id, nome: expect.any(String), papel: 'ORGANIZADOR' },
    });
  });

  it('dá a mesma resposta para senha errada e e-mail desconhecido', async () => {
    const { email } = await api.criarUsuario();
    const errada = await login({ email, senha: 'errada' }).expect(401);
    const desconhecido = await login({ email: 'ninguem@teste.dev', senha: SENHA }).expect(401);
    expect(errada.body.codigo).toBe('CREDENCIAIS_INVALIDAS');
    expect(desconhecido.body).toEqual(errada.body);
  });

  it('aponta os campos inválidos', async () => {
    const res = await login({ email: 'x' }).expect(400);
    expect(res.body).toEqual({
      codigo: 'VALIDACAO',
      mensagem: 'Dados inválidos',
      campos: { email: 'Informe um e-mail válido', senha: 'Informe a senha' },
    });
  });

  it('responde JSON malformado com 400 no formato padrão', async () => {
    const res = await api.http().post('/auth/login').type('json').send('{').expect(400);
    expect(res.body.codigo).toBe('VALIDACAO');
  });
});
