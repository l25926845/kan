-- Add externalTaskId column for deduplication of API-imported cards
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'card' AND column_name = 'externalTaskId'
  ) THEN
    ALTER TABLE card ADD COLUMN "externalTaskId" varchar(255);
    CREATE INDEX "card_external_task_id_idx" ON card ("externalTaskId");
  END IF;
END $$;
