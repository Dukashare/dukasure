ALTER TABLE vendors
  ADD COLUMN city text NOT NULL DEFAULT '',
  ADD COLUMN bio jsonb NOT NULL DEFAULT '{"en":"","sw":""}'::jsonb;
