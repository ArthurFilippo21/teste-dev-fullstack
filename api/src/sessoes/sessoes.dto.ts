import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min, ValidateBy } from 'class-validator';
import { DateTime } from 'luxon';

/** Instante ISO 8601 com offset ("Z" ou "-05:00"): sem offset, o período dependeria do fuso do servidor. */
const EhInstante = () =>
  ValidateBy(
    {
      name: 'ehInstante',
      validator: {
        validate: (v: unknown) =>
          typeof v === 'string' &&
          /^[12]\d{3}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(v) &&
          DateTime.fromISO(v).isValid, // Date.parse aceitaria 30 de fevereiro
      },
    },
    { message: 'Use data e hora ISO 8601 com fuso, ex.: 2026-12-22T00:00:00Z' },
  );

export class ListarSessoesDto {
  @IsOptional()
  @EhInstante()
  de?: string;

  @IsOptional()
  @EhInstante()
  ate?: string;

  @Type(() => Number)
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
