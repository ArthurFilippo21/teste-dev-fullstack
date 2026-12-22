import { zodResolver } from '@hookform/resolvers/zod';
import type { FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ErroApi } from '../api';
import { useCriarSessao, useObservatorios } from '../consultas';
import { formatarPeriodo, precoParaCentavos } from '../formato';
import { fraseDoErro } from '../mensagens';
import { Aviso, Botao, Campo, descricao, ESTILO_CAMPO, Rotulado } from './ui';

// Sem isso, o zod testa `eval` ao carregar, e a CSP registra uma violação no console.
z.config({ jitless: true });

const LOCAL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// Os nomes são os mesmos da API, então o erro que ela devolve já cai no campo certo.
const esquema = z
  .object({
    observatorioId: z.string().min(1, 'Escolha um observatório'),
    alvo: z.string().trim().min(1, 'Informe o alvo').max(120, 'Use até 120 caracteres'),
    inicioLocal: z.string().regex(LOCAL, 'Informe data e hora do início'),
    fimLocal: z.string().regex(LOCAL, 'Informe data e hora do fim'),
    lugares: z
      .string()
      .regex(/^\d+$/, 'Informe um número inteiro de lugares')
      .transform(Number)
      .pipe(z.number().min(1, 'Precisa ter pelo menos 1 lugar').max(1000, 'O máximo é 1000 lugares')),
    precoHoraCentavos: z.string().transform((texto, ctx) => {
      const centavos = precoParaCentavos(texto);
      if (centavos === null) ctx.addIssue({ code: 'custom', message: 'Informe o preço, por exemplo 23,45' });
      else if (centavos < 1) ctx.addIssue({ code: 'custom', message: 'O preço precisa ser maior que zero' });
      else if (centavos > 1_000_000) ctx.addIssue({ code: 'custom', message: 'O máximo é US$ 10.000,00 por hora' });
      return centavos ?? 0;
    }),
  })
  // Mesmo fuso nas duas pontas: o texto ISO já ordena. A API confere de novo com os instantes reais.
  .refine((s) => s.fimLocal > s.inicioLocal, { path: ['fimLocal'], message: 'O fim precisa ser depois do início' });

type Entrada = z.input<typeof esquema>;
type NomeDoCampo = keyof Entrada;

const VAZIO: Entrada = {
  observatorioId: '',
  alvo: '',
  inicioLocal: '',
  fimLocal: '',
  lugares: '',
  precoHoraCentavos: '',
};

export function FormularioSessao() {
  const observatorios = useObservatorios();
  const criar = useCriarSessao();
  const { register, handleSubmit, setError, reset, watch, formState } = useForm<
    Entrada,
    unknown,
    z.output<typeof esquema>
  >({ resolver: zodResolver(esquema), defaultValues: VAZIO });

  const observatorioId = watch('observatorioId');
  const fuso = observatorios.data?.find(({ id }) => id === observatorioId)?.fuso;
  const dicaHorario = `Horário local do observatório${fuso ? ` (${fuso})` : ''}`;
  const erroDe = (nome: NomeDoCampo) => formState.errors[nome]?.message;
  const campo = (nome: NomeDoCampo) => ({ id: nome, erro: erroDe(nome), ...register(nome) });

  const validarEEnviar = handleSubmit((dados) =>
    criar.mutate(dados, {
      onSuccess: () => reset(),
      onError: (erro) => {
        const conhecidos = Object.entries(erro instanceof ErroApi ? erro.campos : {}).filter(
          ([nome]) => nome in VAZIO,
        );
        conhecidos.forEach(([nome, message], i) =>
          setError(nome as NomeDoCampo, { message }, { shouldFocus: i === 0 }),
        );
      },
    }),
  );

  function enviar(evento: FormEvent) {
    criar.reset(); // o resultado da tentativa anterior não vale para esta
    void validarEEnviar(evento);
  }

  const errosNosCampos = criar.error instanceof ErroApi && Object.keys(criar.error.campos).some((c) => c in VAZIO);

  return (
    <form onSubmit={enviar} noValidate className="space-y-5">
      <Rotulado id="observatorioId" rotulo="Observatório" erro={erroDe('observatorioId')}>
        <select
          id="observatorioId"
          disabled={!observatorios.data}
          {...descricao('observatorioId', erroDe('observatorioId'))}
          {...register('observatorioId')}
          className={ESTILO_CAMPO}
        >
          <option value="">{observatorios.isPending ? 'Carregando…' : 'Escolha…'}</option>
          {observatorios.data?.map(({ id, nome }) => (
            <option key={id} value={id}>
              {nome}
            </option>
          ))}
        </select>
      </Rotulado>
      {observatorios.isError && (
        <div className="space-y-2">
          <Aviso tipo="erro">Não foi possível carregar os observatórios.</Aviso>
          <Botao variante="secundario" onClick={() => void observatorios.refetch()}>
            Tentar de novo
          </Botao>
        </div>
      )}
      <Campo rotulo="Alvo" {...campo('alvo')} />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <Campo rotulo="Início" type="datetime-local" dica={dicaHorario} {...campo('inicioLocal')} />
        <Campo rotulo="Fim" type="datetime-local" dica={dicaHorario} {...campo('fimLocal')} />
        <Campo rotulo="Lugares" inputMode="numeric" {...campo('lugares')} />
        <Campo rotulo="Preço por hora (US$)" inputMode="decimal" {...campo('precoHoraCentavos')} />
      </div>
      {criar.isError && !errosNosCampos && <Aviso tipo="erro" focar>{fraseDoErro(criar.error)}</Aviso>}
      {criar.isSuccess && (
        <Aviso tipo="sucesso">
          Sessão criada: {criar.data.alvo},{' '}
          {formatarPeriodo(criar.data.inicio, criar.data.fim, criar.data.observatorio.fuso)}
        </Aviso>
      )}
      <Botao type="submit" disabled={criar.isPending} className="w-full">
        {criar.isPending ? 'Criando…' : 'Criar sessão'}
      </Botao>
    </form>
  );
}
