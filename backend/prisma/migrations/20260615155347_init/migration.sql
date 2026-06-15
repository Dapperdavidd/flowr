-- CreateTable
CREATE TABLE "Cursor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT DEFAULT 1,
    "txDigest" TEXT NOT NULL,
    "eventSeq" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Wallet" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "owner" TEXT NOT NULL,
    "splitRuleActive" BOOLEAN NOT NULL DEFAULT false,
    "createdAtMs" BIGINT,
    "txDigest" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Rule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "walletId" TEXT NOT NULL,
    "owner" TEXT NOT NULL,
    "taxBps" INTEGER NOT NULL,
    "savingsBps" INTEGER NOT NULL,
    "liquidBps" INTEGER NOT NULL,
    "taxAddress" TEXT NOT NULL,
    "savingsAddress" TEXT NOT NULL,
    "txDigest" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Payment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ruleId" TEXT NOT NULL,
    "walletId" TEXT NOT NULL,
    "payer" TEXT NOT NULL,
    "total" BIGINT NOT NULL,
    "taxAmt" BIGINT NOT NULL,
    "savingsAmt" BIGINT NOT NULL,
    "liquidAmt" BIGINT NOT NULL,
    "timestampMs" BIGINT NOT NULL,
    "txDigest" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Escrow" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "payer" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "amount" BIGINT NOT NULL,
    "milestone" TEXT NOT NULL,
    "released" BOOLEAN NOT NULL DEFAULT false,
    "lockedAtMs" BIGINT,
    "releasedAtMs" BIGINT,
    "txDigest" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "Wallet_owner_idx" ON "Wallet"("owner");

-- CreateIndex
CREATE INDEX "Rule_owner_idx" ON "Rule"("owner");

-- CreateIndex
CREATE UNIQUE INDEX "Payment_txDigest_key" ON "Payment"("txDigest");

-- CreateIndex
CREATE INDEX "Payment_walletId_idx" ON "Payment"("walletId");

-- CreateIndex
CREATE INDEX "Escrow_recipient_idx" ON "Escrow"("recipient");

-- CreateIndex
CREATE INDEX "Escrow_payer_idx" ON "Escrow"("payer");
