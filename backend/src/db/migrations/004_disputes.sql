-- Append-only history of order status changes (who, when, from, to).
CREATE TABLE IF NOT EXISTS order_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  actor_user_id uuid REFERENCES users(id),
  event_type text NOT NULL,
  from_status text,
  to_status text,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS order_events_order_idx ON order_events (order_id, created_at);

CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id),
  opened_by uuid NOT NULL REFERENCES users(id),
  reason_code text NOT NULL CHECK (reason_code IN ('not_delivered', 'not_as_described', 'damaged', 'missing_items', 'other')),
  details text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution text CHECK (resolution IN ('vendor', 'buyer')),
  fault_party text CHECK (fault_party IN ('vendor', 'buyer', 'courier', 'none')),
  confirmed_fraud boolean,
  resolution_note text,
  resolved_by uuid REFERENCES users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (status = 'open' OR (resolution IS NOT NULL AND fault_party IS NOT NULL AND confirmed_fraud IS NOT NULL
         AND resolved_by IS NOT NULL AND resolved_at IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS disputes_one_open_per_order ON disputes (order_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS disputes_status_idx ON disputes (status, created_at);

-- Advisory case briefs for the operations team. Never decides anything.
CREATE TABLE IF NOT EXISTS ai_dispute_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dispute_id uuid NOT NULL REFERENCES disputes(id),
  model_version text NOT NULL,
  brief jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_dispute_briefs_dispute_idx ON ai_dispute_briefs (dispute_id, created_at DESC);
