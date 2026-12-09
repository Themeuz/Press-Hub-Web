-- CreateEnum
CREATE TYPE "KeyRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');

-- CreateTable
CREATE TABLE "KeyRequest" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "gameId" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "message" TEXT,
    "status" "KeyRequestStatus" NOT NULL DEFAULT 'PENDING',
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "KeyRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "KeyRequest_userId_createdAt_idx" ON "KeyRequest"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "KeyRequest_gameId_idx" ON "KeyRequest"("gameId");

-- CreateIndex
CREATE INDEX "KeyRequest_status_createdAt_idx" ON "KeyRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "KeyRequest" ADD CONSTRAINT "KeyRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KeyRequest" ADD CONSTRAINT "KeyRequest_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- ===== Regras escritas à mão (o Prisma não as representa no schema.prisma) =====
-- O `migrate dev` acusa drift por causa delas: revise toda migration nova e
-- remova qualquer DROP gerado para estes nomes.

-- Quantidade de chaves por pedido: de 1 a 10.
ALTER TABLE "KeyRequest" ADD CONSTRAINT "KeyRequest_quantity_check"
  CHECK ("quantity" BETWEEN 1 AND 10);

-- reviewedAt é preenchido se e somente se o pedido já foi decidido.
ALTER TABLE "KeyRequest" ADD CONSTRAINT "KeyRequest_reviewedAt_status_check"
  CHECK (("status" = 'PENDING') = ("reviewedAt" IS NULL));

-- No máximo um pedido PENDING por usuário e jogo.
CREATE UNIQUE INDEX "key_request_one_pending_per_user_game"
  ON "KeyRequest"("userId", "gameId") WHERE "status" = 'PENDING';
