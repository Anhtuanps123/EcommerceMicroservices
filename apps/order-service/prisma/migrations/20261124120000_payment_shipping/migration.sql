-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('COD', 'VNPAY');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID', 'REFUNDED');
CREATE TYPE "Carrier" AS ENUM ('GHN', 'GHTK', 'VIETTEL_POST', 'JT', 'OTHER');

-- AlterTable: thêm cột, backfill đơn cũ (subtotal = total, phí ship 0, checkoutId = id)
ALTER TABLE "Order"
ADD COLUMN "checkoutId" TEXT,
ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'COD',
ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
ADD COLUMN "subtotal" DECIMAL(12,2),
ADD COLUMN "shippingFee" DECIMAL(12,2),
ADD COLUMN "discountTotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
ADD COLUMN "carrier" "Carrier",
ADD COLUMN "trackingCode" TEXT,
ADD COLUMN "estimatedDelivery" TIMESTAMP(3),
ADD COLUMN "shippedAt" TIMESTAMP(3),
ADD COLUMN "deliveredAt" TIMESTAMP(3);

UPDATE "Order" SET "checkoutId" = "id", "subtotal" = "total", "shippingFee" = 0,
  "paymentStatus" = CASE WHEN "status" = 'DELIVERED' THEN 'PAID'::"PaymentStatus" ELSE 'UNPAID'::"PaymentStatus" END,
  "deliveredAt" = CASE WHEN "status" = 'DELIVERED' THEN "updatedAt" END;

ALTER TABLE "Order"
ALTER COLUMN "checkoutId" SET NOT NULL,
ALTER COLUMN "subtotal" SET NOT NULL,
ALTER COLUMN "shippingFee" SET NOT NULL;

-- CreateTable
CREATE TABLE "OrderStatusHistory" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "note" TEXT,
    "changedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);

-- Backfill: 1 mốc trạng thái hiện tại cho đơn cũ
INSERT INTO "OrderStatusHistory" ("id", "orderId", "status", "changedBy", "createdAt")
SELECT gen_random_uuid()::text, "id", "status", "sellerId", "updatedAt" FROM "Order";

-- CreateIndex
CREATE INDEX "OrderStatusHistory_orderId_createdAt_idx" ON "OrderStatusHistory"("orderId", "createdAt");
CREATE UNIQUE INDEX "Order_checkoutId_sellerId_key" ON "Order"("checkoutId", "sellerId");

-- AddForeignKey
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
