-- Theo dõi shop (10.8)
CREATE TABLE "ShopFollow" (
    "followerId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ShopFollow_pkey" PRIMARY KEY ("followerId","sellerId")
);

CREATE INDEX "ShopFollow_followerId_createdAt_idx" ON "ShopFollow"("followerId", "createdAt");
CREATE INDEX "ShopFollow_sellerId_idx" ON "ShopFollow"("sellerId");

ALTER TABLE "ShopFollow" ADD CONSTRAINT "ShopFollow_followerId_fkey" FOREIGN KEY ("followerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ShopFollow" ADD CONSTRAINT "ShopFollow_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
