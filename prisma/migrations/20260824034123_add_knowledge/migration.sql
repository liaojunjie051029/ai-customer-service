-- AlterTable
ALTER TABLE "Chat" ADD COLUMN     "imgUrl" TEXT;

-- CreateTable
CREATE TABLE "Knowledge" (
    "id" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "productVariant" TEXT,
    "fileType" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT,
    "storagePath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Knowledge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Knowledge_productName_idx" ON "Knowledge"("productName");

-- CreateIndex
CREATE INDEX "Knowledge_category_idx" ON "Knowledge"("category");
