-- 10.20: giá gốc + % giảm
ALTER TABLE "Product" ADD COLUMN "originalPrice" DECIMAL(12,2),
ADD COLUMN "discountPercent" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "ProductVariant" ADD COLUMN "originalPrice" DECIMAL(12,2);
CREATE INDEX "Product_discountPercent_idx" ON "Product"("discountPercent");
