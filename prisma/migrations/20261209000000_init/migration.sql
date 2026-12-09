-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "TrackMode" AS ENUM ('know', 'observe');

-- CreateEnum
CREATE TYPE "PlannedExpenseKind" AS ENUM ('preset', 'custom');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budget_profiles" (
    "user_id" UUID NOT NULL,
    "goals" TEXT[],
    "monthly_income" INTEGER NOT NULL,
    "raise_expected" BOOLEAN NOT NULL DEFAULT false,
    "raise_month" TEXT,
    "new_income" INTEGER,
    "track_mode" "TrackMode" NOT NULL DEFAULT 'know',
    "leftover" INTEGER,
    "payday" INTEGER NOT NULL DEFAULT 1,
    "timezone" TEXT NOT NULL DEFAULT 'Europe/Moscow',
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "budget_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "planned_expenses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "kind" "PlannedExpenseKind" NOT NULL,
    "category" TEXT,
    "label" TEXT,
    "amount" INTEGER NOT NULL,
    "is_required" BOOLEAN NOT NULL DEFAULT true,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "planned_expenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "debts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "total" INTEGER NOT NULL,
    "monthly_payment" INTEGER NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "debts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "expenses" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL,
    "category" TEXT,
    "note" TEXT,
    "spent_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "expenses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "planned_expenses_user_id_idx" ON "planned_expenses"("user_id");

-- CreateIndex
CREATE INDEX "debts_user_id_idx" ON "debts"("user_id");

-- CreateIndex
CREATE INDEX "expenses_user_id_spent_at_id_idx" ON "expenses"("user_id", "spent_at", "id");

-- AddForeignKey
ALTER TABLE "budget_profiles" ADD CONSTRAINT "budget_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "planned_expenses" ADD CONSTRAINT "planned_expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "debts" ADD CONSTRAINT "debts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
