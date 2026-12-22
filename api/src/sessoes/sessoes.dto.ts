import { Transform } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateBy } from 'class-validator';
import { DateTime } from 'luxon';

const DATA = /^[12]\d{3}-\d{2}-\d{2}$/;
const INSTANTE = /^[12]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

export const ehDataSimples = (valor: string) => DATA.test(valor);

/** Data simples ou instante com fuso: hora sem fuso dependeria do relógio do servidor. */
const EhDataOuInstante = () =>
  ValidateBy(
    {
      name: 'ehDataOuInstante',
      validator: {
        validate: (v: unknown) =>
          typeof v === 'string' &&
          (DATA.test(v) || INSTANTE.test(v)) &&
          // O Luxon recusa 30 de fevereiro; o Date.parse, um fuso impossível como +99:99.
          DateTime.fromISO(v).isValid &&
          !Number.isNaN(Date.parse(v)),
      },
    },
    { message: 'Use uma data (2026-12-22) ou data e hora com fuso (2026-12-22T00:00:00Z)' },
  );

/** Em `?de=&ate=&pagina=`, vazio é o mesmo que ausente. */
const VazioEhAusente = () => Transform(({ value }) => (value === '' ? undefined : value));

export class ListarSessoesDto {
  @VazioEhAusente()
  @IsOptional()
  @EhDataOuInstante()
  de?: string;

  @VazioEhAusente()
  @IsOptional()
  @EhDataOuInstante()
  ate?: string;

  @Transform(({ value }) => (value ? Number(value) : 1))
  @Max(100_000, { message: 'Página inválida' })
  @Min(1, { message: 'A página começa em 1' })
  @IsInt({ message: 'Página inválida' })
  pagina: number = 1;
}

const LOCAL = /^[12]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export class CriarSessaoDto {
  @IsUUID(undefined, { message: 'Escolha um observatório' })
  observatorioId: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @MaxLength(120, { message: 'Use até 120 caracteres' })
  @Matches(/^[^\p{Cc}\p{Cs}]+$/u, { message: 'Informe o alvo' })
  @IsString({ message: 'Informe o alvo' })
  alvo: string;

  /** Horário local do observatório, sem fuso: "2026-12-10T22:00". */
  @Matches(LOCAL, { message: 'Informe data e hora do início' })
  inicioLocal: string;

  @Matches(LOCAL, { message: 'Informe data e hora do fim' })
  fimLocal: string;

  @Max(1000, { message: 'O máximo é 1000 lugares' })
  @Min(1, { message: 'Precisa ter pelo menos 1 lugar' })
  @IsInt({ message: 'Informe um número inteiro de lugares' })
  lugares: number;

  @Max(1_000_000, { message: 'O máximo é US$ 10.000,00 por hora' })
  @Min(1, { message: 'O preço precisa ser maior que zero' })
  @IsInt({ message: 'Informe o preço em centavos inteiros' })
  precoHoraCentavos: number;
}
