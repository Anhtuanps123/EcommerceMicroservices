ALTER TABLE "CartItem" ADD COLUMN "variantId" TEXT NOT NULL DEFAULT '';
DROP INDEX "CartItem_cartId_productId_key";
CREATE UNIQUE INDEX "CartItem_cartId_productId_variantId_key" ON "CartItem"("cartId", "productId", "variantId");
ALTER TABLE "OrderItem" ADD COLUMN "variantId" TEXT,
ADD COLUMN "variantLabel" TEXT,
ADD COLUMN "sku" TEXT;
