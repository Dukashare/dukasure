ALTER TABLE vendors
  ADD COLUMN IF NOT EXISTS city text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS bio jsonb NOT NULL DEFAULT '{"en":"","sw":""}'::jsonb;
