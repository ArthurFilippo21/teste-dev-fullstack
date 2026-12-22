import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
import { DateTime } from 'luxon';
import { localParaInstante } from '../src/dominio/horario';
import { calcularValorCentavos } from '../src/dominio/valor';

const prisma = new PrismaClient();

async function main() {
  if ((await prisma.usuario.count()) > 0) {
    console.log('Banco já tem dados: seed ignorado.');
    return;
  }
  const senha = process.env.SEED_SENHA;
  if (!senha) throw new Error('Defina SEED_SENHA no .env');
  const senhaHash = await hash(senha, 10);

  await prisma.$transaction(async (tx) => {
    const ilha = await tx.observatorio.create({
      data: { nome: 'Observatório Ilha Vermelha', fuso: 'Atlantic/Canary' },
    });
    const serra = await tx.observatorio.create({
      data: { nome: 'Observatório Serra Azul', fuso: 'America/New_York' },
    });

    await tx.usuario.create({
      data: { nome: 'Olga Organizadora', email: 'organizador@ceuremoto.test', senhaHash, papel: 'ORGANIZADOR' },
    });
    const [ana] = await tx.usuario.createManyAndReturn({
      data: [
        { nome: 'Ana Astrônoma', email: 'ana@ceuremoto.test', senhaHash, papel: 'ASTRONOMO' },
        { nome: 'Bruno Astrônomo', email: 'bruno@ceuremoto.test', senhaHash, papel: 'ASTRONOMO' },
        { nome: 'Carla Astrônoma', email: 'carla@ceuremoto.test', senhaHash, papel: 'ASTRONOMO' },
      ],
    });

    const criarSessao = (
      observatorio: { id: string; fuso: string },
      alvo: string,
      inicioLocal: string,
      fimLocal: string,
      lugares: number,
      precoHoraCentavos: number,
    ) =>
      tx.sessao.create({
        data: {
          observatorioId: observatorio.id,
          alvo,
          inicio: localParaInstante(inicioLocal, observatorio.fuso),
          fim: localParaInstante(fimLocal, observatorio.fuso),
          lugares,
          precoHoraCentavos,
        },
      });

    // Os três exemplos do enunciado, já reservados pela Ana: US$ 175,88, US$ 160,00 e US$ 140,00.
    const exemplos = [
      await criarSessao(ilha, 'Nebulosa de Órion', '2026-12-15T20:00', '2026-12-16T03:30', 5, 2345),
      await criarSessao(serra, 'Galáxia de Andrômeda', '2026-12-10T22:00', '2026-12-11T06:00', 5, 2000),
      await criarSessao(serra, 'Aglomerado do Presépio', '2027-03-13T22:00', '2027-03-14T06:00', 5, 2000),
    ];
    for (const { id, inicio, fim, precoHoraCentavos } of exemplos) {
      await tx.reserva.create({
        data: {
          sessaoId: id,
          astronomoId: ana.id,
          inicio,
          fim,
          valorCentavos: calcularValorCentavos(inicio, fim, precoHoraCentavos),
        },
      });
    }

    // Próximos dias, para a tela de Sessões ter o que mostrar (12 sessões forçam a paginação).
    const dia = (dias: number) => DateTime.now().setZone('America/New_York').plus({ days: dias }).toISODate();
    // Encostadas: a segunda começa quando a primeira termina.
    await criarSessao(ilha, 'Saturno', `${dia(1)}T20:00`, `${dia(2)}T00:00`, 4, 1850);
    await criarSessao(ilha, 'Júpiter', `${dia(2)}T00:00`, `${dia(2)}T04:00`, 4, 1850);
    // Sobrepostas, em observatórios diferentes.
    await criarSessao(ilha, 'Nebulosa do Caranguejo', `${dia(2)}T22:00`, `${dia(3)}T04:00`, 3, 2345);
    await criarSessao(serra, 'Plêiades', `${dia(2)}T20:00`, `${dia(3)}T01:30`, 3, 2000);
    // Um lugar só.
    await criarSessao(serra, 'Nebulosa Cabeça de Cavalo', `${dia(3)}T21:00`, `${dia(4)}T01:30`, 1, 3000);

    const alvos = ['Galáxia do Triângulo', 'Nebulosa Roseta', 'Marte', 'Galáxia do Charuto', 'Aglomerado Duplo', 'Urano', 'Galáxia de Bode'];
    for (const [i, alvo] of alvos.entries()) {
      const d = 3 + (i % 4);
      await criarSessao(i % 2 ? serra : ilha, alvo, `${dia(d)}T19:30`, `${dia(d)}T23:45`, 2 + i, 1500 + i * 125);
    }
  }, { timeout: 30_000 });
  console.log('Seed concluído.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
