# Decisões

## 1. Como as regras 1 e 2 resistem a duas requisições simultâneas?

A lotação resiste a partir de um lock na sessão: entre A e B, vence quem pega o lock primeiro; o outro espera,
conta os lugares de novo e recebe 409. A sobreposição resiste com uma validação direto no banco (uma constraint),
garantindo que nenhum astrônomo tenha duas reservas ativas em horários que se cruzam.
Regras: [`regras_no_banco`](api/prisma/migrations/20261222120100_regras_no_banco/migration.sql) e [`lotacao_no_banco`](api/prisma/migrations/20261222121500_lotacao_no_banco/migration.sql).
Teste que prova: [`concorrencia.int-spec.ts`](api/test/concorrencia.int-spec.ts).

## 2. Que caminho um horário faz do formulário até o banco e de volta à tela?

O organizador digita o horário local do observatório, e o formulário envia esse texto sem fuso.
A API converte para um instante exato usando o fuso do observatório, não o de quem está digitando
([`horario.ts`](api/src/dominio/horario.ts)), e o banco guarda esse instante. Na volta, a API manda o instante e o fuso,
e a tela mostra o horário local do observatório ([`formato.ts`](web/src/formato.ts)).
O fuso entra em dois pontos: na conversão da API e na exibição da tela.

## 3. Dois trechos que a IA gerou e eu corrigi ou descartei

1. A IA deixava reservar e cancelar uma sessão já encerrada, com resposta de sucesso. Corrigi para 409 (`2fb6662`):
   a sessão encerrada é histórico, e criar ou cancelar algo nela mudaria um fato que já aconteceu.
2. A IA garantia a lotação só no código da API. Descartei essa versão e decidi levar a regra para o banco (`2fb6662`):
   com integradores ou vários pontos de escrita, ela vale para todos e mantém os dados consistentes.

## 4. Que índices criei e para quais consultas?

Em `sessoes`, `(inicio, id)` atende a listagem por período, ordenada e paginada. Em `reservas`, `(sessao_id, status)`
atende a contagem de lugares, e `(astronomo_id, criada_em)`, a tela "Minhas reservas". O e-mail único atende o login.
O índice GiST é da constraint de sobreposição, e o único `(id, inicio, fim)` existe para a chave estrangeira
que mantém a reserva com o mesmo horário da sessão.

## 5. O que eu mudaria antes de colocar em produção?

Primeiro, segurança: limitar as tentativas de login, que hoje não têm bloqueio, e trocar o token do `localStorage`
por um cookie `httpOnly`, que o JavaScript não consegue ler. Depois, operação: logs, métricas e backup do banco.
Por último, editar e excluir sessões, que ficou fora do escopo: antes é preciso definir o que acontece com o horário
e o valor de quem já reservou.
