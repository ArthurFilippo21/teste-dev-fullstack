import { useState } from 'react';
import type { Sessao } from '../api';
import { EstadoLista } from '../componentes/EstadoLista';
import { Paginacao } from '../componentes/Paginacao';
import { ResumoSessao } from '../componentes/ResumoSessao';
import { Aviso, Botao, Cartao, Titulo } from '../componentes/ui';
import { useReservar, useSessoes } from '../consultas';
import { formatarDolar } from '../formato';
import { fraseDoErro } from '../mensagens';

export function Sessoes() {
  const [pagina, setPagina] = useState(1);
  const consulta = useSessoes({ pagina }); // sem período, a API devolve os próximos 7 dias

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
  const livres = sessao.lugares - sessao.lugaresOcupados;

  return (
    <Cartao>
      <ResumoSessao sessao={sessao} />
      <p>
        {livres} de {sessao.lugares} lugares livres
      </p>
      <p>
        <strong>{formatarDolar(sessao.precoHoraCentavos)}</strong> por hora
      </p>
      {reservar.isError && <Aviso tipo="erro">{fraseDoErro(reservar.error)}</Aviso>}
      {reservar.isSuccess && sessao.minhaReservaId && (
        <Aviso tipo="sucesso">Reserva feita. Valor: {formatarDolar(reservar.data.valorCentavos)}</Aviso>
      )}
      {sessao.minhaReservaId ? (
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
