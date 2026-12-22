import { EstadoLista } from '../componentes/EstadoLista';
import { ResumoSessao } from '../componentes/ResumoSessao';
import { SituacaoReserva } from '../componentes/SituacaoReserva';
import { Cartao, Titulo } from '../componentes/ui';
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
          <ul className="space-y-4">
            {reservas.map((reserva) => (
              <Cartao key={reserva.id}>
                <ResumoSessao sessao={reserva.sessao} />
                <SituacaoReserva reserva={reserva} />
              </Cartao>
            ))}
          </ul>
        )}
      </EstadoLista>
    </>
  );
}
