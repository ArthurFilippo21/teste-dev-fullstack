-- Regra 2 no banco: vale para qualquer escritor, não só para a API.
-- O FOR UPDATE põe em fila quem disputa a mesma sessão. A contagem é um comando à parte,
-- então, em READ COMMITTED (o padrão), já enxerga o que a transação anterior confirmou.
CREATE FUNCTION reservas_conferir_lotacao() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  total integer;
  ocupados integer;
BEGIN
  SELECT lugares INTO total FROM sessoes WHERE id = NEW.sessao_id FOR UPDATE;

  SELECT count(*) INTO ocupados
    FROM reservas
   WHERE sessao_id = NEW.sessao_id AND status = 'ATIVA' AND id <> NEW.id;

  IF ocupados >= total THEN
    RAISE EXCEPTION 'reservas_lotacao: a sessão já tem % de % lugares ocupados', ocupados, total
      USING ERRCODE = 'check_violation', CONSTRAINT = 'reservas_lotacao';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER reservas_lotacao
  BEFORE INSERT OR UPDATE OF status, sessao_id ON reservas
  FOR EACH ROW WHEN (NEW.status = 'ATIVA')
  EXECUTE FUNCTION reservas_conferir_lotacao();
