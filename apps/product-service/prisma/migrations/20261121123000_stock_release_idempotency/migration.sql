CREATE TABLE "StockRelease" (
    "operationId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StockRelease_pkey" PRIMARY KEY ("operationId")
);
