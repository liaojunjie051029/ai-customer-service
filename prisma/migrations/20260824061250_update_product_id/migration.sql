/*
  Warnings:

  - You are about to drop the column `productVariant` on the `Knowledge` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Knowledge" DROP COLUMN "productVariant",
ADD COLUMN     "productId" TEXT;
