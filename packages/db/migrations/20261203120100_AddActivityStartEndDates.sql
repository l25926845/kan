-- Add start/end date fields to card activity history alongside the legacy due-date columns.
-- Idempotent: safe to re-run.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card_activity' AND column_name = 'fromStartDate'
  ) THEN
    ALTER TABLE "card_activity" ADD COLUMN "fromStartDate" timestamp;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card_activity' AND column_name = 'toStartDate'
  ) THEN
    ALTER TABLE "card_activity" ADD COLUMN "toStartDate" timestamp;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card_activity' AND column_name = 'fromEndDate'
  ) THEN
    ALTER TABLE "card_activity" ADD COLUMN "fromEndDate" timestamp;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card_activity' AND column_name = 'toEndDate'
  ) THEN
    ALTER TABLE "card_activity" ADD COLUMN "toEndDate" timestamp;
  END IF;
END $$;
--> statement-breakpoint
