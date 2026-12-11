-- P1: add a lifecycle status to cards (not_started/in_progress/pending_review/
-- completed/blocked) and a status-change activity type. Idempotent.
DO $$
BEGIN
  BEGIN
    ALTER TYPE "card_activity_type" ADD VALUE 'card.updated.status';
  EXCEPTION WHEN duplicate_object THEN NULL;
  END;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'card_status') THEN
    CREATE TYPE "card_status" AS ENUM ('not_started','in_progress','pending_review','completed','blocked');
  END IF;
END $$;
--> statement-breakpoint
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card' AND column_name = 'status'
  ) THEN
    ALTER TABLE "card" ADD COLUMN "status" "card_status" NOT NULL DEFAULT 'not_started';
  END IF;
END $$;
--> statement-breakpoint
-- Backfill existing cards from their list position where inferable.
UPDATE "card" c SET "status" = CASE
  WHEN l.name IN ('已完成', 'Done', 'Completed', 'Archived') THEN 'completed'::"card_status"
  WHEN l.name IN ('进行中', 'In Progress', 'Active') THEN 'in_progress'::"card_status"
  ELSE 'not_started'::"card_status"
END
FROM "list" l WHERE c."listId" = l.id;
--> statement-breakpoint
