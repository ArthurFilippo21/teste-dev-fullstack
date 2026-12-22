-- Regras que o schema do Prisma não expressa. Não aceitar DROP destas constraints em migrations futuras.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE sessoes
  ADD CONSTRAINT sessoes_fim_depois_inicio CHECK (fim > inicio),
  ADD CONSTRAINT sessoes_lugares_min CHECK (lugares >= 1),
  ADD CONSTRAINT sessoes_preco_positivo CHECK (preco_hora_centavos > 0);

-- Regra 1: '[)' exclui o fim do intervalo, então sessões encostadas são permitidas.
ALTER TABLE reservas
  ADD CONSTRAINT reservas_valor_nao_negativo CHECK (valor_centavos >= 0),
  ADD CONSTRAINT reservas_sem_sobreposicao
    EXCLUDE USING gist (
      astronomo_id WITH =,
      tstzrange(inicio, fim, '[)') WITH &&
    ) WHERE (status = 'ATIVA');
