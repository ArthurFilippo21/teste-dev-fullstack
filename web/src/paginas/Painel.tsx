import { useId, useState } from 'react';
import type { Sessao } from '../api';
import { EstadoLista } from '../componentes/EstadoLista';
import { FormularioSessao } from '../componentes/FormularioSessao';
import { Paginacao } from '../componentes/Paginacao';
import { ResumoSessao } from '../componentes/ResumoSessao';
import { SituacaoReserva } from '../componentes/SituacaoReserva';
import { Botao, Campo, Cartao, Titulo } from '../componentes/ui';
import { useReservasDaSessao, useSessoes } from '../consultas';
import { formatarDolar } from '../formato';

const DIA_MS = 24 * 3_600_000;
const diaIso = (daquiA: number) => new Date(Date.now() + daquiA * DIA_MS).toISOString().slice(0, 10);

// O dia vale para observatórios em qualquer fuso, então o período vai do primeiro lugar
// do mundo onde ele começa (UTC+14) ao último onde termina (UTC-12).
const inicioDoDia = (dia: string) => `${dia}T00:00:00+14:00`;
const fimDoDia = (dia: string) => `${dia}T23:59:59-12:00`;

// Ao digitar 2027, o campo de data passa por 0002, 0020 e 0202.
const anoCompleto = (dia: string) => dia === '' || dia >= '1000';

export function Painel() {
  return (
    <>
      <Titulo>Painel do organizador</Titulo>
      <section aria-labelledby="nova" className="mb-8">
        <h2 id="nova" className="mb-3 text-xl font-semibold">
          Nova sessão
        </h2>
        <FormularioSessao />
      </section>
      <section aria-labelledby="lista">
        <h2 id="lista" className="mb-3 text-xl font-semibold">
          Sessões e reservas
        </h2>
        <ListaSessoes />
      </section>
    </>
  );
}

function ListaSessoes() {
  const [periodo, setPeriodo] = useState(() => ({ de: diaIso(0), ate: diaIso(90) }));
  const [filtro, setFiltro] = useState(periodo);
  const [pagina, setPagina] = useState(1);
  const consulta = useSessoes({
    pagina,
    de: filtro.de && inicioDoDia(filtro.de),
    ate: filtro.ate && fimDoDia(filtro.ate),
  });

  function mudar(parte: Partial<typeof periodo>) {
    const novo = { ...periodo, ...parte };
    setPeriodo(novo);
    if (!anoCompleto(novo.de) || !anoCompleto(novo.ate)) return;
    setFiltro(novo);
    setPagina(1);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="de"
          type="date"
          rotulo="De"
          value={periodo.de}
          max={periodo.ate}
          onChange={(e) => mudar({ de: e.target.value })}
        />
        <Campo
          id="ate"
          type="date"
          rotulo="Até"
          value={periodo.ate}
          min={periodo.de}
          onChange={(e) => mudar({ ate: e.target.value })}
        />
      </div>
      <EstadoLista consulta={consulta} estaVazia={(d) => d.total === 0} vazia="Nenhuma sessão neste período.">
        {(dados) => (
          <>
            <ul className="space-y-4">
              {dados.itens.map((sessao) => (
                <SessaoDoPainel key={sessao.id} sessao={sessao} />
              ))}
            </ul>
            <Paginacao dados={dados} carregando={consulta.isPlaceholderData} aoMudar={setPagina} />
          </>
        )}
      </EstadoLista>
    </div>
  );
}

function SessaoDoPainel({ sessao }: { sessao: Sessao }) {
  const [aberta, setAberta] = useState(false);
  const idReservas = useId();
  return (
    <Cartao>
      <ResumoSessao sessao={sessao} nivel="h3" />
      <p>
        {sessao.lugaresOcupados} de {sessao.lugares} lugares ocupados ·{' '}
        <strong>{formatarDolar(sessao.precoHoraCentavos)}</strong> por hora
      </p>
      <Botao
        variante="secundario"
        aria-expanded={aberta}
        aria-controls={idReservas}
        onClick={() => setAberta(!aberta)}
      >
        {aberta ? 'Ocultar reservas' : 'Ver reservas'}
        <span className="sr-only"> de {sessao.alvo}</span>
      </Botao>
      <div id={idReservas}>{aberta && <ReservasDaSessao sessaoId={sessao.id} />}</div>
    </Cartao>
  );
}

function ReservasDaSessao({ sessaoId }: { sessaoId: string }) {
  return (
    <EstadoLista
      consulta={useReservasDaSessao(sessaoId)}
      estaVazia={(reservas) => reservas.length === 0}
      vazia="Ninguém reservou esta sessão ainda."
    >
      {(reservas) => (
        <ul className="divide-y divide-slate-700 border-t border-slate-700">
          {reservas.map((reserva) => (
            <li key={reserva.id} className="space-y-2 py-3">
              <p className="font-medium">{reserva.astronomo.nome}</p>
              <p className="text-sm break-all text-slate-300">{reserva.astronomo.email}</p>
              <SituacaoReserva reserva={reserva} de={reserva.astronomo.nome} />
            </li>
          ))}
        </ul>
      )}
    </EstadoLista>
  );
}
