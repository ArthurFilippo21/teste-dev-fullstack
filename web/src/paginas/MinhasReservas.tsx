import { EstadoLista } from '../componentes/EstadoLista';
import { LinhaSessao } from '../componentes/LinhaSessao';
import { SituacaoReserva } from '../componentes/SituacaoReserva';
import { Titulo } from '../componentes/ui';
import { useMinhasReservas } from '../consultas';

export function MinhasReservas() {
  return (
    <>
      <Titulo>Minhas reservas</Titulo>
      <EstadoLista
        consulta={useMinhasReservas()}
        estaVazia={(reservas) => reservas.length === 0}
        vazia="Você ainda não tem reservas. Escolha uma em Sessões."
      >
        {(reservas) => (
          <ul className="@container">
            {reservas.map((reserva) => (
              <LinhaSessao
                key={reserva.id}
                sessao={reserva.sessao}
                titulo="h2"
                apagada={reserva.status === 'CANCELADA' || new Date(reserva.sessao.fim) <= new Date()}
                acoes={<SituacaoReserva reserva={reserva} />}
              />
            ))}
          </ul>
        )}
      </EstadoLista>
    </>
  );
}
