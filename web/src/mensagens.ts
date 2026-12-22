import { ErroApi } from './api';

const FRASES: Record<string, string> = {
  SOBREPOSICAO: 'Você já tem outra sessão nesse horário',
  SESSAO_LOTADA: 'Esta sessão acabou de lotar',
  SESSAO_ENCERRADA: 'Esta sessão já terminou',
  INDISPONIVEL: 'Muita gente ao mesmo tempo. Tente de novo.',
  CREDENCIAIS_INVALIDAS: 'E-mail ou senha incorretos',
  SEM_CONEXAO: 'Não foi possível falar com o servidor. Verifique sua conexão.',
  SEM_PERMISSAO: 'Você não tem permissão para fazer isso',
  NAO_ENCONTRADO: 'Isso não existe mais. Atualize a página.',
};

export function fraseDoErro(erro: unknown): string {
  const frase =
    erro instanceof ErroApi &&
    (erro.codigo === 'VALIDACAO' ? Object.values(erro.campos)[0] : FRASES[erro.codigo]);
  return frase || 'Algo deu errado. Tente de novo.';
}
