-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('ORGANIZADOR', 'ASTRONOMO');

-- CreateEnum
CREATE TYPE "StatusReserva" AS ENUM ('ATIVA', 'CANCELADA');

-- CreateTable
CREATE TABLE "observatorios" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "fuso" TEXT NOT NULL,

    CONSTRAINT "observatorios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "papel" "Papel" NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessoes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "observatorio_id" UUID NOT NULL,
    "alvo" TEXT NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fim" TIMESTAMPTZ(3) NOT NULL,
    "lugares" INTEGER NOT NULL,
    "preco_hora_centavos" INTEGER NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reservas" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "sessao_id" UUID NOT NULL,
    "astronomo_id" UUID NOT NULL,
    "status" "StatusReserva" NOT NULL DEFAULT 'ATIVA',
    "valor_centavos" INTEGER NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL,
    "fim" TIMESTAMPTZ(3) NOT NULL,
    "criada_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelada_em" TIMESTAMPTZ(3),

    CONSTRAINT "reservas_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "sessoes_inicio_id_idx" ON "sessoes"("inicio", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sessoes_id_inicio_fim_key" ON "sessoes"("id", "inicio", "fim");

-- CreateIndex
CREATE INDEX "reservas_sessao_id_status_idx" ON "reservas"("sessao_id", "status");

-- CreateIndex
CREATE INDEX "reservas_astronomo_id_criada_em_idx" ON "reservas"("astronomo_id", "criada_em");

-- AddForeignKey
ALTER TABLE "sessoes" ADD CONSTRAINT "sessoes_observatorio_id_fkey" FOREIGN KEY ("observatorio_id") REFERENCES "observatorios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_sessao_id_inicio_fim_fkey" FOREIGN KEY ("sessao_id", "inicio", "fim") REFERENCES "sessoes"("id", "inicio", "fim") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reservas" ADD CONSTRAINT "reservas_astronomo_id_fkey" FOREIGN KEY ("astronomo_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

