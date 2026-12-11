-- P0: replace the single due date with a start/end date range on cards,
-- and add a board-level switch requiring dates on project-type boards.
-- Idempotent: safe to re-run if the drizzle journal is out of sync.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card' AND column_name = 'startDate'
  ) THEN
    ALTER TABLE "card" ADD COLUMN "startDate" timestamp;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card' AND column_name = 'endDate'
  ) THEN
    ALTER TABLE "card" ADD COLUMN "endDate" timestamp;
  END IF;
END $$;
--> statement-breakpoint
-- Migrate existing due dates to end dates only while the old column still exists.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card' AND column_name = 'dueDate'
  ) THEN
    UPDATE "card" SET "endDate" = "dueDate" WHERE "dueDate" IS NOT NULL;
    ALTER TABLE "card" DROP COLUMN "dueDate";
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'board' AND column_name = 'requireDates'
  ) THEN
    ALTER TABLE "board" ADD COLUMN "requireDates" boolean NOT NULL DEFAULT false;
  END IF;
END $$;
--> statement-breakpoint
