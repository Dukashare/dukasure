ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS phone_number text;
