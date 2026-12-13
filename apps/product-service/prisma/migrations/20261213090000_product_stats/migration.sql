-- Thống kê bán / đánh giá cho sort + lọc nâng cao (10.11)
ALTER TABLE "Product" ADD COLUMN "soldCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "ratingSum" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "ratingCount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "ratingAvg" DOUBLE PRECISION NOT NULL DEFAULT 0;

CREATE INDEX "Product_price_idx" ON "Product"("price");
CREATE INDEX "Product_soldCount_idx" ON "Product"("soldCount");
CREATE INDEX "Product_ratingAvg_idx" ON "Product"("ratingAvg");

CREATE TABLE "ProcessedEvent" (
    "eventId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessedEvent_pkey" PRIMARY KEY ("eventId")
);
