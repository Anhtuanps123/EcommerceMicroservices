-- Huỷ đơn an toàn khi Product Service lỗi (9.5d)
ALTER TABLE "Order" ADD COLUMN "stockReleasePending" BOOLEAN NOT NULL DEFAULT false;
