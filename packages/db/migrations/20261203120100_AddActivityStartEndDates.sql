-- Add start/end date fields to card activity history alongside the legacy due-date columns.
ALTER TABLE "card_activity" ADD COLUMN IF NOT EXISTS "fromStartDate" timestamp;--> statement-breakpoint
ALTER TABLE "card_activity" ADD COLUMN IF NOT EXISTS "toStartDate" timestamp;--> statement-breakpoint
ALTER TABLE "card_activity" ADD COLUMN IF NOT EXISTS "fromEndDate" timestamp;--> statement-breakpoint
ALTER TABLE "card_activity" ADD COLUMN IF NOT EXISTS "toEndDate" timestamp;--> statement-breakpoint
