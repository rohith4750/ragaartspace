-- AlterTable
ALTER TABLE "Artwork" ADD COLUMN     "boxContents" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "choices" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "material" TEXT NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE "CustomOrder" (
    "id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "idea" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "size" TEXT,
    "neededBy" DATE,
    "similarTo" TEXT,
    "customerName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "status" TEXT NOT NULL DEFAULT 'New',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CustomOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CustomOrderPhoto" (
    "id" TEXT NOT NULL,
    "customOrderId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "CustomOrderPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CustomOrder_createdAt_idx" ON "CustomOrder"("createdAt");

-- CreateIndex
CREATE INDEX "CustomOrderPhoto_customOrderId_idx" ON "CustomOrderPhoto"("customOrderId");

-- AddForeignKey
ALTER TABLE "CustomOrderPhoto" ADD CONSTRAINT "CustomOrderPhoto_customOrderId_fkey" FOREIGN KEY ("customOrderId") REFERENCES "CustomOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Everything in the shop so far is a canvas painting, sold in two finishes.
UPDATE "Artwork" SET "material" = 'Canvas', "choices" = ARRAY['Gallery Wrapped', 'Rolled Canvas'];

-- The shop now has one category for all paintings.
UPDATE "Artwork" SET "category" = 'Paintings' WHERE "category" IN ('Spiritual', 'Mandala', 'Zen', 'Minimalist');
