-- AlterTable
ALTER TABLE "AiMessage" ADD COLUMN     "productIds" TEXT[] DEFAULT ARRAY[]::TEXT[];
