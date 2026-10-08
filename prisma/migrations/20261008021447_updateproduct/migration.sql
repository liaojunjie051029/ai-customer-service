/*
  Warnings:

  - Added the required column `FromPath` to the `ProductSeries` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ProductSeries" ADD COLUMN     "FromPath" TEXT NOT NULL;
