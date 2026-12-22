import { ErroApi } from './api';

const FRASES: Record<string, string> = {
  SOBREPOSICAO: 'Você já tem outra sessão nesse horário',
  SESSAO_LOTADA: 'Esta sessão acabou de lotar',
  CREDENCIAIS_INVALIDAS: 'E-mail ou senha incorretos',
  SEM_CONEXAO: 'Não foi possível falar com o servidor. Verifique sua conexão.',
  SEM_PERMISSAO: 'Você não tem permissão para fazer isso',
  NAO_ENCONTRADO: 'Isso não existe mais. Atualize a página.',
};

export const fraseDoErro = (erro: unknown) =>
  (erro instanceof ErroApi && FRASES[erro.codigo]) || 'Algo deu errado. Tente de novo.';
