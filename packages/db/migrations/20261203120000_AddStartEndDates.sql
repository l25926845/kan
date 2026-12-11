-- P0: replace the single due date with a start/end date range on cards,
-- and add a board-level switch requiring dates on project-type boards.
ALTER TABLE "card" ADD COLUMN IF NOT EXISTS "startDate" timestamp;--> statement-breakpoint
ALTER TABLE "card" ADD COLUMN IF NOT EXISTS "endDate" timestamp;--> statement-breakpoint
-- Migrate existing due dates to end dates before dropping the old column.
UPDATE "card" SET "endDate" = "dueDate" WHERE "dueDate" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "card" DROP COLUMN IF EXISTS "dueDate";--> statement-breakpoint
ALTER TABLE "board" ADD COLUMN IF NOT EXISTS "requireDates" boolean NOT NULL DEFAULT false;--> statement-breakpoint
