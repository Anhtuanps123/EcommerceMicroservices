-- Hoàn stock idempotent theo operationId (9.5d)
CREATE TABLE "StockRelease" (
    "operationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockRelease_pkey" PRIMARY KEY ("operationId")
);
