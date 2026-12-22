# Céu Remoto

Venda de lugares em sessões noturnas de observação em telescópios controlados pela internet.
O organizador cria sessões; o astrônomo reserva um lugar e vê quanto vai pagar.

API em NestJS, Prisma e PostgreSQL 16 (`api/`). Web em React, Vite e Tailwind (`web/`).

## Rodar

Precisa de Docker com Compose.

```bash
cp -n .env.example .env; docker compose up --build
```

Sobe banco, API e web, aplica as migrations e cria os dados de exemplo. Abra http://localhost:5180.

| Papel | E-mail |
|---|---|
| Organizador | `organizador@ceuremoto.test` |
| Astrônomos | `ana@ceuremoto.test`, `bruno@ceuremoto.test`, `carla@ceuremoto.test` |

A senha de todos é a `SEED_SENHA` do `.env`. A Ana já tem as três reservas dos exemplos do enunciado (US$ 175,88, US$ 160,00 e US$ 140,00).
O seed só roda com o banco vazio e cria sessões para os dias seguintes; para renovar as datas: `docker compose down -v` e suba de novo.

Os valores do `.env.example` são públicos e servem só para rodar na sua máquina. Antes de expor o sistema, troque todos; para o `JWT_SECRET`, use `openssl rand -hex 32`.

As portas (5440, 3333 e 5180) mudam no `.env`. Se mudar a da API ou a da web, ajuste também `VITE_API_URL` ou `CORS_ORIGEM`.

## Estrutura

```
api/prisma/       schema, migrations (com as regras no banco) e seed
api/src/dominio/  contas puras de valor e de horário, sem banco nem HTTP
api/src/comum/    erros com código, conexão com o banco e variáveis de ambiente
api/src/<área>/   auth, sessoes, reservas e observatorios: a rota valida, o service decide
api/test/         integração com PostgreSQL real
web/src/paginas/      uma por tela, com o teste ao lado
web/src/componentes/  o que as telas compartilham
web/src/consultas.ts  leitura, gravação e atualização das listas (TanStack Query)
```

A regra fica o mais perto possível do dado: o banco garante, a API traduz e a tela explica.

## Regras no banco

As duas regras críticas são garantidas pelo PostgreSQL, com qualquer número de requisições simultâneas e para qualquer programa que grave no banco:

- **Sem sobreposição:** a exclusion constraint `reservas_sem_sobreposicao` recusa dois intervalos que se cruzam para o mesmo astrônomo. O intervalo não inclui o fim, então sessões encostadas passam.
- **Lotação:** o trigger `reservas_lotacao` trava a linha da sessão, conta as reservas ativas e recusa a que passar do limite. A trava põe em fila quem disputa o último lugar.

A API só traduz a recusa para 409. O banco também confere fim depois do início, lugares, preço e se a reserva tem o mesmo horário da sessão.
A lotação supõe o isolamento padrão do PostgreSQL (READ COMMITTED) e não cobre uma redução de `lugares` depois das reservas, que o sistema não oferece.

## Testar

Precisa de Node 22 ou mais novo, do Docker e do `.env` criado acima.

```bash
npm ci && npm test
```

Sobe o banco, confere os tipos e roda os testes da API (unidade e integração, em um PostgreSQL real e em um banco separado) e da web (componentes).

| Regra | Onde está | Teste |
|---|---|---|
| Sem sobreposição, inclusive simultânea | constraint `reservas_sem_sobreposicao` na [migration](api/prisma/migrations/20261222120100_regras_no_banco/migration.sql) | [`concorrencia.int-spec.ts`](api/test/concorrencia.int-spec.ts) |
| Lotação, inclusive simultânea | trigger `reservas_lotacao` na [migration](api/prisma/migrations/20261222121500_lotacao_no_banco/migration.sql) | [`concorrencia.int-spec.ts`](api/test/concorrencia.int-spec.ts) |
| Valor em centavos | [`valor.ts`](api/src/dominio/valor.ts) | [`valor.spec.ts`](api/src/dominio/valor.spec.ts) |
| Horário do observatório | [`horario.ts`](api/src/dominio/horario.ts) e [`formato.ts`](web/src/formato.ts) | [`horario.spec.ts`](api/src/dominio/horario.spec.ts) e [`formato.test.ts`](web/src/formato.test.ts), com o navegador em Tóquio |
| Reserva de outra pessoa devolve 404 | `visivelPara` em [`reservas.service.ts`](api/src/reservas/reservas.service.ts) | [`reservas.int-spec.ts`](api/test/reservas.int-spec.ts) |
| 409 vira frase na tela | [`mensagens.ts`](web/src/mensagens.ts) | [`Sessoes.test.tsx`](web/src/paginas/Sessoes.test.tsx) |

## Decisões que o enunciado deixou em aberto

- `GET /sessoes` exige login: "todos" foi lido como os dois papéis.
- Duas rotas extras: `GET /observatorios`, para o formulário, e `GET /sessoes/:id/reservas`, para o painel.
- Reservar de novo uma sessão já reservada devolve `SOBREPOSICAO`, mesmo que ela esteja cheia.
- Sessão encerrada não aceita reserva nem cancelamento: 409 `SESSAO_ENCERRADA`. Enquanto está em andamento, aceita os dois.
- `de` e `ate` aceitam data simples (`2026-12-22`, em UTC, com o dia final incluído) ou data e hora com fuso. Sem período, valem os próximos 7 dias.
- O período filtra pelo início da sessão.
- Cancelar uma reserva já cancelada devolve 200 com a reserva como está.
- Um horário local que não existe (início do horário de verão) é recusado. Um que acontece duas vezes (fim do horário de verão) fica com a primeira ocorrência.
- O período do painel vale para observatórios em qualquer fuso, então pode incluir sessões de um dia vizinho.
- Limites: 1000 lugares, US$ 10.000,00 por hora e 24 horas por sessão.

## O que ficou de fora

- Cadastro de usuários, edição e exclusão de sessões.
- Renovação de token: ele vale 8 horas e depois é preciso entrar de novo.
- Paginação em "Minhas reservas" e nas reservas de uma sessão.
- Limite de tentativas de login.
- Teste ponta a ponta automatizado; o fluxo completo foi conferido no navegador, em 390 px e com outro fuso.
