-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('COD');
CREATE TYPE "PaymentStatus" AS ENUM ('UNPAID', 'PAID', 'CANCELLED');

-- AlterTable
ALTER TABLE "Order"
  ADD COLUMN "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "shippingFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "paymentMethod" "PaymentMethod" NOT NULL DEFAULT 'COD',
  ADD COLUMN "paymentStatus" "PaymentStatus" NOT NULL DEFAULT 'UNPAID',
  ADD COLUMN "carrier" TEXT,
  ADD COLUMN "trackingCode" TEXT,
  ADD COLUMN "estimatedDelivery" TIMESTAMP(3);

-- Đơn cũ: chưa có phí ship → subtotal = total; trạng thái thanh toán theo trạng thái đơn
UPDATE "Order" SET "subtotal" = "total";
UPDATE "Order" SET "paymentStatus" = 'PAID' WHERE "status" = 'DELIVERED';
UPDATE "Order" SET "paymentStatus" = 'CANCELLED' WHERE "status" = 'CANCELLED';

-- CreateTable
CREATE TABLE "OrderStatusHistory" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" "OrderStatus" NOT NULL,
    "changedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OrderStatusHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OrderStatusHistory_orderId_createdAt_idx" ON "OrderStatusHistory"("orderId", "createdAt");
ALTER TABLE "OrderStatusHistory" ADD CONSTRAINT "OrderStatusHistory_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
