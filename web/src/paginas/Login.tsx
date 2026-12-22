import { useMutation } from '@tanstack/react-query';
import type { FormEvent } from 'react';
import { api } from '../api';
import { RastrosDeEstrelas } from '../componentes/RastrosDeEstrelas';
import { Aviso, Botao, Campo, Titulo } from '../componentes/ui';
import { fraseDoErro } from '../mensagens';
import { guardarLogin, type LoginAtivo } from '../login';

export function Login() {
  const entrar = useMutation({
    mutationFn: (corpo: { email: string; senha: string }) =>
      api<LoginAtivo>('/auth/login', { method: 'POST', corpo }),
    onSuccess: guardarLogin,
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    entrar.mutate({ email: String(dados.get('email')), senha: String(dados.get('senha')) });
  }

  return (
    <main className="grid min-h-dvh grid-rows-[minmax(11rem,32dvh)_1fr] lg:grid-cols-[1.35fr_1fr] lg:grid-rows-1">
      <div className="relative overflow-hidden lg:border-r lg:border-linha">
        <RastrosDeEstrelas className="absolute inset-0 size-full" />
        <p className="absolute bottom-4 left-4 bg-ceu px-3 py-2 font-titulo text-3xl leading-none font-extrabold font-stretch-[125%] sm:left-6 lg:bottom-10 lg:left-10 lg:px-5 lg:py-4 lg:text-6xl">
          Céu Remoto
        </p>
      </div>
      <div className="mx-auto w-full max-w-md px-4 py-10 sm:px-6 lg:self-center">
        <Titulo>Entrar</Titulo>
        <p className="-mt-4 mb-8 text-suave">Reserve seu lugar em telescópios do mundo todo, sem sair de casa.</p>
        <form onSubmit={enviar} className="space-y-5">
          <Campo id="email" name="email" type="email" spellCheck={false} rotulo="E-mail" autoComplete="username" required />
          <Campo id="senha" name="senha" type="password" rotulo="Senha" autoComplete="current-password" required />
          {entrar.isError && <Aviso tipo="erro" focar>{fraseDoErro(entrar.error)}</Aviso>}
          <Botao type="submit" disabled={entrar.isPending} className="w-full">
            {entrar.isPending ? 'Entrando…' : 'Entrar'}
          </Botao>
        </form>
      </div>
    </main>
  );
}
