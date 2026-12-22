import { useState } from 'react';
import type { Sessao } from '../api';
import { EstadoLista } from '../componentes/EstadoLista';
import { LinhaSessao } from '../componentes/LinhaSessao';
import { ListaPorNoite } from '../componentes/ListaPorNoite';
import { Paginacao } from '../componentes/Paginacao';
import { Aviso, Botao, Titulo } from '../componentes/ui';
import { useReservar, useSessoes } from '../consultas';
import { formatarDolar } from '../formato';
import { fraseDoErro } from '../mensagens';

function proximos7Dias() {
  const agora = Date.now();
  return { de: new Date(agora).toISOString(), ate: new Date(agora + 7 * 24 * 3_600_000).toISOString() };
}

export function Sessoes() {
  const [pagina, setPagina] = useState(1);
  // Fixo enquanto a tela está aberta: se andasse com o relógio, a paginação poderia pular sessões.
  const [periodo] = useState(proximos7Dias);
  const consulta = useSessoes({ pagina, ...periodo });

  return (
    <>
      <Titulo>Próximas noites</Titulo>
      <EstadoLista
        consulta={consulta}
        estaVazia={(dados) => dados.total === 0}
        vazia="Nenhuma sessão nos próximos 7 dias."
      >
        {(dados) => (
          <>
            <ListaPorNoite sessoes={dados.itens} titulo="h2">
              {(sessao) => <SessaoReservavel key={sessao.id} sessao={sessao} />}
            </ListaPorNoite>
            <Paginacao dados={dados} carregando={consulta.isPlaceholderData} aoMudar={setPagina} />
          </>
        )}
      </EstadoLista>
    </>
  );
}

function SessaoReservavel({ sessao }: { sessao: Sessao }) {
  const reservar = useReservar();
  // Vale a resposta da reserva, mesmo que a atualização da lista tenha falhado.
  const reservada = sessao.minhaReservaId !== null || reservar.isSuccess;
  const livres = sessao.lugares - sessao.lugaresOcupados;

  const acoes = (
    <>
      <div className="tabular-nums">
        <p className="font-titulo text-2xl leading-tight font-bold">{formatarDolar(sessao.valorCentavos)}</p>
        <p className="text-sm text-suave">{formatarDolar(sessao.precoHoraCentavos)} por hora</p>
        <p className="text-sm text-suave">
          {livres} de {sessao.lugares} {sessao.lugares === 1 ? 'lugar livre' : 'lugares livres'}
        </p>
      </div>
      {reservar.isError && !reservada && <Aviso tipo="erro" focar>{fraseDoErro(reservar.error)}</Aviso>}
      {reservar.isSuccess && (
        <Aviso tipo="sucesso" focar>
          Reserva feita. Valor: {formatarDolar(reservar.data.valorCentavos)}
        </Aviso>
      )}
      {reservada ? (
        <p className="font-semibold">Você já reservou</p>
      ) : (
        <Botao
          disabled={reservar.isPending || livres <= 0}
          onClick={() => reservar.mutate(sessao.id)}
          className="w-full"
        >
          {reservar.isPending ? 'Reservando…' : livres <= 0 ? 'Lotada' : 'Reservar'}
          <span className="sr-only"> {sessao.alvo}</span>
        </Botao>
      )}
    </>
  );

  return <LinhaSessao sessao={sessao} titulo="h3" reguaNoTopo apagada={livres <= 0 && !reservada} acoes={acoes} />;
}
