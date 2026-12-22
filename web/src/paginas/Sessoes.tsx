import { useState } from 'react';
import type { Sessao } from '../api';
import { EstadoLista } from '../componentes/EstadoLista';
import { Paginacao } from '../componentes/Paginacao';
import { ResumoSessao } from '../componentes/ResumoSessao';
import { Aviso, Botao, Cartao, Titulo } from '../componentes/ui';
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
      <Titulo>Sessões</Titulo>
      <EstadoLista
        consulta={consulta}
        estaVazia={(dados) => dados.total === 0}
        vazia="Nenhuma sessão nos próximos 7 dias."
      >
        {(dados) => (
          <>
            <ul className="space-y-4">
              {dados.itens.map((sessao) => (
                <CartaoSessao key={sessao.id} sessao={sessao} />
              ))}
            </ul>
            <Paginacao dados={dados} carregando={consulta.isPlaceholderData} aoMudar={setPagina} />
          </>
        )}
      </EstadoLista>
    </>
  );
}

function CartaoSessao({ sessao }: { sessao: Sessao }) {
  const reservar = useReservar();
  // Vale a resposta da reserva, mesmo que a atualização da lista tenha falhado.
  const reservada = sessao.minhaReservaId !== null || reservar.isSuccess;
  const livres = sessao.lugares - sessao.lugaresOcupados;

  return (
    <Cartao>
      <ResumoSessao sessao={sessao} />
      <p>
        {livres} de {sessao.lugares} lugares livres
      </p>
      <p>
        <strong>{formatarDolar(sessao.valorCentavos)}</strong> no total
      </p>
      <p>{formatarDolar(sessao.precoHoraCentavos)} por hora      </p>
      {reservar.isError && !reservada && <Aviso tipo="erro">{fraseDoErro(reservar.error)}</Aviso>}
      {reservar.isSuccess && (
        <Aviso tipo="sucesso" focar>
          Reserva feita. Valor: {formatarDolar(reservar.data.valorCentavos)}
        </Aviso>
      )}
      {reservada ? (
        <p className="font-medium text-emerald-300">Você já reservou</p>
      ) : (
        <Botao
          disabled={reservar.isPending || livres <= 0}
          onClick={() => reservar.mutate(sessao.id)}
          className="w-full sm:w-auto"
        >
          {reservar.isPending ? 'Reservando…' : livres <= 0 ? 'Lotada' : 'Reservar'}
          <span className="sr-only"> {sessao.alvo}</span>
        </Botao>
      )}
    </Cartao>
  );
}
