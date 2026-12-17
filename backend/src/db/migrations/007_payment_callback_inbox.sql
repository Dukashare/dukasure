CREATE TABLE IF NOT EXISTS payment_callback_inbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  callback_hash text NOT NULL UNIQUE,
  checkout_request_id text NOT NULL,
  merchant_request_id text NOT NULL,
  result_code integer NOT NULL,
  payload jsonb NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  reconciled_at timestamptz
);

CREATE INDEX IF NOT EXISTS payment_callback_inbox_unreconciled_idx
  ON payment_callback_inbox (received_at)
  WHERE reconciled_at IS NULL;
