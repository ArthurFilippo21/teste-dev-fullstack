# Revisão de código

A numeração segue os trechos abaixo, copiados do enunciado com as linhas quebradas pelo PDF reunidas.

## Trecho 1: API

```text
 1  router.get('/reservas', async (req, res) => {
 2    const { astronomoId, status } = req.query;
 3    const r = await db.query(
 4      `SELECT * FROM reservas WHERE astronomo_id = ${astronomoId} AND status = '${status}'`
 5    );
 6    for (const x of r.rows) {
 7      x.sessao = (await db.query('SELECT * FROM sessoes WHERE id = $1', [x.sessao_id])).rows[0];
 8    }
 9    res.json(r.rows);
10  });
11
12  router.post('/sessoes/:id/reservas', async (req, res) => {
13    const { astronomoId, precoHora } = req.body;
14    const sessao = (await db.query('SELECT * FROM sessoes WHERE id = $1', [req.params.id])).rows[0];
15    const conflito = await db.query(
16      `SELECT 1 FROM reservas r JOIN sessoes s ON s.id = r.sessao_id
17        WHERE r.astronomo_id = $1 AND s.inicio < $3 AND s.fim > $2`,
18      [astronomoId, sessao.inicio, sessao.fim]
19    );
20    if (conflito.rowCount > 0) return res.status(400).send('Conflito');
21    const horas = (sessao.fim.getTime() - sessao.inicio.getTime()) / 3_600_000;
22    const valor = horas * precoHora;
23    db.query(
24      'INSERT INTO reservas (sessao_id, astronomo_id, valor, status) VALUES ($1, $2, $3, $4)',
25      [sessao.id, astronomoId, valor, 'ATIVA']
26    );
27    res.status(201).json({ ok: true });
28  });
```

| Linha | Gravidade | Problema e motivo |
|---|---|---|
| 4 | Alta | **SQL injection.** `astronomoId` e `status` entram no texto da consulta. `?astronomoId=1 OR 1=1 --` devolve as reservas de todo mundo. |
| 2, 4 | Alta | **Identidade vinda da query string.** Trocar o id mostra as reservas de outra pessoa (regra 7). Precisa vir do token. |
| 13, 25 | Alta | **Identidade vinda do corpo.** Qualquer um reserva em nome de outro. |
| 13, 22 | Alta | **Preço vindo do cliente.** Enviar `precoHora: 0` reserva de graça. O preço é o da sessão no banco. |
| 1, 12 | Alta | **Nenhuma verificação de login ou papel** nas rotas. Se houver middleware antes, o código ainda assim ignora o usuário dele. |
| 12–26 | Alta | **Lotação nunca verificada.** `lugares` não é consultado, então a sessão aceita reservas sem limite (regra 2). |
| 15–26 | Alta | **Corrida entre verificar e gravar.** Dois pedidos simultâneos passam pela checagem antes de qualquer INSERT e os dois gravam (regra 3). Falta transação com lock e uma constraint no banco. |
| 23 | Alta | **INSERT sem `await`.** Responde 201 antes de gravar. Se o INSERT falhar, o cliente acredita que reservou, e a promise rejeitada sem tratamento pode derrubar o processo. |
| 17 | Alta | **Reserva cancelada conta como conflito.** Falta `r.status = 'ATIVA'`; quem cancela não consegue reservar de novo no horário (regra 6). |
| 14, 18 | Alta | **Sessão inexistente não vira 404.** `sessao` fica `undefined` e a linha 18 lança TypeError. No Express 4, isso vira uma rejeição sem tratamento: basta um id que não existe para derrubar a API. |
| 22 | Alta | **Dinheiro em ponto flutuante, sem arredondar.** 7,5 h × 2345 = 17587,5, que não é um número inteiro de centavos (regra 4). |
| 1, 12 | Alta | **Erros assíncronos sem tratamento.** No Express 4, a rejeição de um handler `async` não chega ao middleware de erro: a requisição fica sem resposta e, do Node 15 em diante, o processo cai por padrão. |
| 4 | Alta | **Filtro por `status` sempre aplicado.** A tela não envia esse parâmetro (trecho 2, linha 6), então a consulta procura `status = 'undefined'`: a lista vem vazia ou, se a coluna for enum, dá erro. |
| 2, 13, 14 | Média | **Entrada sem validação.** Id malformado ou `status` desconhecido vira erro do banco, em vez de 400. |
| 20 | Média | **Status e corpo errados no conflito.** Deveria ser 409 com código legível por máquina (`SOBREPOSICAO`), não 400 com texto. |
| 6–8 | Média | **Consulta N+1.** Cem reservas fazem 101 consultas em série. Um JOIN resolve. |
| 3–9 | Média | **Lista sem paginação nem ordem.** Cresce sem limite, e a tela já envia `pagina`, que é ignorada. |
| 14–26 | Média | **Sessão encerrada aceita reserva.** Nada compara o fim da sessão com a hora atual. |
| 4, 7, 14 | Baixa | **`SELECT *`** expõe qualquer coluna nova sem que ninguém decida isso. |
| 27 | Baixa | **`{ ok: true }` não devolve a reserva.** O cliente fica sem o id e sem o valor que vai pagar. |

### Corrigido

A lotação aparece aqui como contagem com lock, para o trecho se explicar sozinho; neste repositório ela fica em um trigger.
Supõe `autenticar`, que valida o JWT e preenche `req.usuario`, e a constraint `reservas_sem_sobreposicao` deste repositório
([migration](api/prisma/migrations/20261222120100_regras_no_banco/migration.sql)).
As colunas também são as deste repositório (valor em centavos, cópia de início e fim na reserva), mais `anotacao`, que só existe na versão antiga e a tela mostra.

```ts
const POR_PAGINA = 10;
const Listar = z.object({
  status: z.enum(['ATIVA', 'CANCELADA']).optional(),
  pagina: z.coerce.number().int().min(1).max(100_000).default(1),
});
const Id = z.uuid();

class ErroHttp extends Error {
  constructor(readonly status: number, readonly codigo: string) {
    super(codigo);
  }
}

const exigirAstronomo: RequestHandler = (req, _res, next) =>
  next(req.usuario.papel === 'ASTRONOMO' ? undefined : new ErroHttp(403, 'SEM_PERMISSAO'));

/** Leva a rejeição do handler até o middleware de erro (o Express 4 não faz isso sozinho). */
const rota =
  (handler: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    handler(req, res).catch(next);
  };

router.get('/reservas', autenticar, exigirAstronomo, rota(async (req, res) => {
  const filtro = Listar.safeParse(req.query);
  if (!filtro.success) throw new ErroHttp(400, 'VALIDACAO');
  const { status, pagina } = filtro.data;

  const { rows } = await db.query(
    `SELECT r.id, r.status, r.valor_centavos, r.criada_em, r.anotacao,
            json_build_object('id', s.id, 'alvo', s.alvo, 'inicio', s.inicio, 'fim', s.fim,
                              'observatorio', json_build_object('nome', o.nome, 'fuso', o.fuso)) AS sessao
       FROM reservas r
       JOIN sessoes s ON s.id = r.sessao_id
       JOIN observatorios o ON o.id = s.observatorio_id
      WHERE r.astronomo_id = $1 AND ($2::text IS NULL OR r.status::text = $2)
      ORDER BY r.criada_em DESC, r.id
      LIMIT $3 OFFSET $4`,
    // Uma linha a mais diz se existe próxima página, sem um COUNT.
    [req.usuario.id, status ?? null, POR_PAGINA + 1, (pagina - 1) * POR_PAGINA],
  );
  res.json({ itens: rows.slice(0, POR_PAGINA), pagina, temProxima: rows.length > POR_PAGINA });
}));

router.post('/sessoes/:id/reservas', autenticar, exigirAstronomo, rota(async (req, res) => {
  const id = Id.safeParse(req.params.id);
  if (!id.success) throw new ErroHttp(400, 'VALIDACAO');

  const cliente = await db.connect(); // a transação precisa de uma única conexão
  try {
    await cliente.query('BEGIN');
    // Locks sempre na ordem astrônomo → sessão, para duas reservas não travarem uma à outra.
    const astronomo = await cliente.query('SELECT 1 FROM usuarios WHERE id = $1 FOR UPDATE', [req.usuario.id]);
    if (astronomo.rowCount === 0) throw new ErroHttp(401, 'NAO_AUTENTICADO'); // usuário apagado
    const { rows: [sessao] } = await cliente.query(
      'SELECT id, inicio, fim, lugares, preco_hora_centavos FROM sessoes WHERE id = $1 FOR UPDATE',
      [id.data],
    );
    if (!sessao) throw new ErroHttp(404, 'NAO_ENCONTRADO');

    if (sessao.fim <= new Date()) throw new ErroHttp(409, 'SESSAO_ENCERRADA');

    const { rows: [{ ocupados, minhas }] } = await cliente.query(
      `SELECT count(*)::int AS ocupados,
              (count(*) FILTER (WHERE astronomo_id = $2))::int AS minhas
         FROM reservas WHERE sessao_id = $1 AND status = 'ATIVA'`,
      [sessao.id, req.usuario.id],
    );
    if (minhas > 0) throw new ErroHttp(409, 'SOBREPOSICAO');
    if (ocupados >= sessao.lugares) throw new ErroHttp(409, 'SESSAO_LOTADA');

    const valor = calcularValorCentavos(sessao.inicio, sessao.fim, sessao.preco_hora_centavos);
    const { rows: [reserva] } = await cliente.query(
      `INSERT INTO reservas (sessao_id, astronomo_id, inicio, fim, valor_centavos, status)
       VALUES ($1, $2, $3, $4, $5, 'ATIVA')
       RETURNING id, status, valor_centavos, criada_em`,
      [sessao.id, req.usuario.id, sessao.inicio, sessao.fim, valor],
    );
    await cliente.query('COMMIT');
    res.status(201).json(reserva);
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => {}); // se a conexão caiu, vale o erro original
    // 23P01: a exclusion constraint recusou um horário sobreposto.
    if ((erro as { code?: string }).code === '23P01') throw new ErroHttp(409, 'SOBREPOSICAO');
    throw erro;
  } finally {
    cliente.release();
  }
}));

// Registrado depois de todas as rotas.
app.use(((erro, _req, res, _next) => {
  if (erro instanceof ErroHttp) return res.status(erro.status).json({ codigo: erro.codigo });
  console.error(erro);
  res.status(500).json({ codigo: 'ERRO_INTERNO' });
}) satisfies ErrorRequestHandler);
```

`calcularValorCentavos` é a função de [`api/src/dominio/valor.ts`](api/src/dominio/valor.ts).

## Trecho 2: tela

```text
 1  function MinhasReservas({ astronomoId }: { astronomoId: string }) {
 2    const [itens, setItens] = useState<any[]>([]);
 3    const [pagina, setPagina] = useState(1);
 4
 5    useEffect(() => {
 6      fetch(`/api/reservas?astronomoId=${astronomoId}&pagina=${pagina}`)
 7        .then((r) => r.json())
 8        .then(setItens);
 9    }, [astronomoId]);
10
11    return (
12      <div>
13        <ul>
14          {itens.map((r, i) => (
15            <li key={i} onClick={() => abrirDetalhe(r.id)}>
16              <span dangerouslySetInnerHTML={{ __html: r.anotacao }} />
17              {new Date(r.sessao.inicio).toLocaleString()} — US$ {r.valor.toFixed(2)}
18            </li>
19          ))}
20        </ul>
21        <button onClick={() => setPagina(pagina + 1)}>Próxima</button>
22      </div>
23    );
24  }
```

| Linha | Gravidade | Problema e motivo |
|---|---|---|
| 16 | Alta | **XSS armazenado.** Uma anotação com `<img src=x onerror=...>` executa script na sessão de quem abre a lista. O React já escapa texto: basta `{r.anotacao}`. |
| 9 | Alta | **`pagina` fora das dependências.** Clicar em "Próxima" muda o estado, mas não busca nada: a paginação não funciona. |
| 17 | Alta | **Horário no fuso do navegador.** A regra 5 pede sempre o do observatório. A pessoa pode perder a sessão. |
| 1, 6 | Média | **Identidade enviada pela tela.** A API deve tirá-la do token. É alta se o servidor confiar nela, como no trecho 1. |
| 7 | Média | **`r.ok` ignorado.** Num 401 ou 500, o objeto de erro vai para `itens` e `itens.map` quebra a tela. |
| 6–8 | Média | **Sem carregando, vazio e erro.** Falha de rede e lista vazia ficam iguais: tela em branco, sem "Tentar de novo". |
| 5–9 | Média | **Respostas fora de ordem.** Sem cancelar o pedido anterior, uma página lenta pode sobrescrever a mais nova. |
| 17 | Média | **Valor na unidade errada.** Com o valor em centavos (regra 4), mostra "US$ 17588.00". Também usa ponto no lugar da vírgula, e `toFixed` quebra se o driver devolver `numeric` como texto. |
| 15 | Média | **`<li>` clicável.** Não recebe foco nem responde a Enter, e o leitor de tela não o anuncia. Precisa ser um botão. |
| 21 | Média | **"Próxima" sem limite e sem "Anterior".** Avança para páginas vazias e não volta. |
| 6 | Média | **A busca não envia o token.** Com a API corrigida, que exige login, a resposta seria sempre 401. |
| 15 | Baixa | **Índice como `key`.** Ao trocar de página, o React reaproveita o item errado. Usar `r.id`. |
| 2 | Baixa | **`any[]`.** Desliga a checagem que apontaria o erro do valor. |

### Corrigido

Supõe a rota corrigida acima. `api` é o cliente HTTP que envia o token e lança erro quando a resposta não é 2xx;
`formatarPeriodo` e `formatarDolar` são as funções de [`web/src/formato.ts`](web/src/formato.ts).

```tsx
type Reserva = {
  id: string;
  anotacao: string | null;
  valor_centavos: number;
  sessao: { alvo: string; inicio: string; fim: string; observatorio: { nome: string; fuso: string } };
};
type Pagina = { itens: Reserva[]; pagina: number; temProxima: boolean };

function MinhasReservas({ abrirDetalhe }: { abrirDetalhe: (id: string) => void }) {
  const [pagina, setPagina] = useState(1);
  // O React Query cuida de respostas fora de ordem, erro e nova tentativa.
  const { data, isPending, isError, isFetching, refetch } = useQuery({
    queryKey: ['minhas-reservas', pagina],
    queryFn: ({ signal }) => api<Pagina>(`/reservas?pagina=${pagina}`, { signal }),
  });

  if (isPending) return <p>Carregando…</p>;
  if (isError) {
    return (
      <div role="alert">
        <p>Não foi possível carregar suas reservas.</p>
        <button type="button" disabled={isFetching} onClick={() => void refetch()}>
          Tentar de novo
        </button>
      </div>
    );
  }
  if (data.itens.length === 0 && pagina === 1) return <p>Você ainda não tem reservas.</p>;

  return (
    <div>
      <ul>
        {data.itens.map(({ id, anotacao, valor_centavos, sessao }) => (
          <li key={id}>
            <button type="button" onClick={() => abrirDetalhe(id)}>
              {sessao.alvo}, {sessao.observatorio.nome}
            </button>
            {anotacao && <p>{anotacao}</p>}
            <p>
              {formatarPeriodo(sessao.inicio, sessao.fim, sessao.observatorio.fuso)} (horário do observatório),{' '}
              {formatarDolar(valor_centavos)}
            </p>
          </li>
        ))}
      </ul>
      <nav aria-label="Paginação">
        <button type="button" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>
          Anterior
        </button>
        <button type="button" disabled={!data.temProxima} onClick={() => setPagina(pagina + 1)}>
          Próxima
        </button>
      </nav>
    </div>
  );
}
```
