-- =============================================================================
-- VYBEME Initial PostgreSQL Migration (0001_init.sql)
-- Generated as reference DDL matching database/prisma/schema.prisma
-- Run `npx prisma migrate deploy --schema=database/prisma/schema.prisma` in prod.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS "Agency" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "name" TEXT NOT NULL UNIQUE,
  "slug" TEXT NOT NULL UNIQUE,
  "ownerId" UUID NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "verified" BOOLEAN NOT NULL DEFAULT FALSE,
  "commissionRate" DECIMAL(5,4) NOT NULL DEFAULT 0.1500,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "User" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "email" TEXT NOT NULL UNIQUE,
  "phone" TEXT UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "role" TEXT NOT NULL DEFAULT 'USER',
  "accountStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
  "dateOfBirth" DATE NOT NULL,
  "acceptedTermsAt" TIMESTAMPTZ NOT NULL,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "phoneVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  "onboardingCompleted" BOOLEAN NOT NULL DEFAULT FALSE,
  "isOnline" BOOLEAN NOT NULL DEFAULT FALSE,
  "lastActiveAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "agencyId" UUID REFERENCES "Agency"("id"),
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_user_role_status" ON "User"("role", "accountStatus");
CREATE INDEX IF NOT EXISTS "idx_user_online_active" ON "User"("isOnline", "lastActiveAt");

CREATE TABLE IF NOT EXISTS "Wallet" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "userId" UUID NOT NULL UNIQUE REFERENCES "User"("id") ON DELETE CASCADE,
  "coins" INTEGER NOT NULL DEFAULT 0 CHECK ("coins" >= 0),
  "diamonds" INTEGER NOT NULL DEFAULT 0 CHECK ("diamonds" >= 0),
  "creatorEarningsInr" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "promotionalCredits" INTEGER NOT NULL DEFAULT 0,
  "pendingRewardsInr" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "withdrawableBalanceInr" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS "LedgerEntry" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "walletId" UUID NOT NULL REFERENCES "Wallet"("id"),
  "userId" UUID NOT NULL,
  "type" TEXT NOT NULL,
  "currency" TEXT NOT NULL,
  "amount" DECIMAL(14,2) NOT NULL,
  "balanceAfter" DECIMAL(14,2) NOT NULL,
  "referenceId" TEXT NOT NULL,
  "idempotencyKey" TEXT NOT NULL UNIQUE,
  "description" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "idx_ledger_user_created" ON "LedgerEntry"("userId", "createdAt" DESC);
