import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { api } from '../api';
import { Aviso, Botao, Campo, Titulo } from '../componentes/ui';
import { fraseDoErro } from '../mensagens';
import { iniciarSessao, type SessaoUsuario } from '../sessaoUsuario';

export function Login() {
  const entrar = useMutation({
    mutationFn: (corpo: { email: string; senha: string }) =>
      api<SessaoUsuario>('/auth/login', { method: 'POST', corpo }),
    onSuccess: iniciarSessao,
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    entrar.mutate({ email: String(dados.get('email')), senha: String(dados.get('senha')) });
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-12">
      <p className="mb-6 font-bold text-amber-300">Céu Remoto</p>
      <Titulo>Entrar</Titulo>
      <form onSubmit={enviar} className="space-y-4">
        <Campo id="email" name="email" type="email" rotulo="E-mail" autoComplete="username" required />
        <Campo id="senha" name="senha" type="password" rotulo="Senha" autoComplete="current-password" required />
        {entrar.isError && <Aviso tipo="erro">{fraseDoErro(entrar.error)}</Aviso>}
        <Botao type="submit" disabled={entrar.isPending} className="w-full">
          {entrar.isPending ? 'Entrando…' : 'Entrar'}
        </Botao>
      </form>
    </main>
  );
}
