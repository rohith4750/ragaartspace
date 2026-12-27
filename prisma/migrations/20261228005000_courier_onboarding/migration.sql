-- Additive migration: CourierPartner table for courier onboarding & management.
-- Does not alter any existing table or data.

CREATE TABLE IF NOT EXISTS "CourierPartner" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL DEFAULT 'custom',
    "trackingUrlTemplate" TEXT,
    "pickupAddress" TEXT,
    "contactName" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "accountId" TEXT,
    "apiEnvKey" TEXT,
    "codSupported" BOOLEAN NOT NULL DEFAULT false,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourierPartner_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CourierPartner_name_key" ON "CourierPartner"("name");
CREATE INDEX IF NOT EXISTS "CourierPartner_isActive_idx" ON "CourierPartner"("isActive");
