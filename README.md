# Céu Remoto

Venda de lugares em sessões noturnas de observação em telescópios controlados pela internet.
O organizador cria sessões; o astrônomo reserva um lugar e vê quanto vai pagar.

API em NestJS, Prisma e PostgreSQL 16 (`api/`). Web em React, Vite e Tailwind (`web/`).

## Rodar

Precisa de Docker com Compose.

```bash
cp -n .env.example .env && docker compose up --build
```

Sobe banco, API e web, aplica as migrations e cria os dados de exemplo. Abra http://localhost:5180.

| Papel | E-mail |
|---|---|
| Organizador | `organizador@ceuremoto.test` |
| Astrônomos | `ana@ceuremoto.test`, `bruno@ceuremoto.test`, `carla@ceuremoto.test` |

A senha de todos é a `SEED_SENHA` do `.env`. A Ana já tem as três reservas dos exemplos do enunciado (US$ 175,88, US$ 160,00 e US$ 140,00).
O seed só roda com o banco vazio e cria sessões para os dias seguintes; para renovar as datas: `docker compose down -v` e suba de novo.

As portas (5440, 3333 e 5180) mudam no `.env`. Se mudar a da API ou a da web, ajuste também `VITE_API_URL` ou `CORS_ORIGEM`.

## Testar

Precisa de Node 22 ou mais novo, do Docker e do `.env` criado acima.

```bash
npm ci && npm test
```

Sobe o banco, confere os tipos e roda os testes da API (unidade e integração, em um PostgreSQL real e em um banco separado) e da web (componentes).

| Regra | Onde está | Teste |
|---|---|---|
| Sem sobreposição, inclusive simultânea | constraint `reservas_sem_sobreposicao` na [migration](api/prisma/migrations/20261222120100_regras_no_banco/migration.sql) | [`concorrencia.int-spec.ts`](api/test/concorrencia.int-spec.ts) |
| Lotação, inclusive simultânea | lock da sessão em [`reservas.service.ts`](api/src/reservas/reservas.service.ts) | [`concorrencia.int-spec.ts`](api/test/concorrencia.int-spec.ts) |
| Valor em centavos | [`valor.ts`](api/src/dominio/valor.ts) | [`valor.spec.ts`](api/src/dominio/valor.spec.ts) |
| Horário do observatório | [`horario.ts`](api/src/dominio/horario.ts) e [`formato.ts`](web/src/formato.ts) | [`horario.spec.ts`](api/src/dominio/horario.spec.ts) e [`formato.test.ts`](web/src/formato.test.ts), com o navegador em Tóquio |
| Reserva de outra pessoa devolve 404 | `visivelPara` em [`reservas.service.ts`](api/src/reservas/reservas.service.ts) | [`reservas.int-spec.ts`](api/test/reservas.int-spec.ts) |
| 409 vira frase na tela | [`mensagens.ts`](web/src/mensagens.ts) | [`Sessoes.test.tsx`](web/src/paginas/Sessoes.test.tsx) |

## Decisões que o enunciado deixou em aberto

- `GET /sessoes` exige login: "todos" foi lido como os dois papéis.
- Duas rotas extras: `GET /observatorios`, para o formulário, e `GET /sessoes/:id/reservas`, para o painel.
- Reservar de novo uma sessão já reservada devolve `SOBREPOSICAO`, mesmo que ela esteja cheia.
- Cancelar uma reserva já cancelada devolve 200 com a reserva como está.
- Um horário local que não existe (início do horário de verão) é recusado. Um que acontece duas vezes (fim do horário de verão) fica com a primeira ocorrência.
- O período do painel vale para observatórios em qualquer fuso, então pode incluir sessões de um dia vizinho.
- Limites: 1000 lugares, US$ 10.000,00 por hora e 24 horas por sessão.

## O que ficou de fora

- Cadastro de usuários, edição e exclusão de sessões.
- Bloqueio para reservar ou cancelar uma sessão que já começou: o enunciado não define, e a tela só lista as futuras.
- Renovação de token: ele vale 8 horas e depois é preciso entrar de novo.
- Paginação em "Minhas reservas" e nas reservas de uma sessão.
- Limite de tentativas de login.
- Teste ponta a ponta automatizado; o fluxo completo foi conferido no navegador, em 390 px e com outro fuso.
