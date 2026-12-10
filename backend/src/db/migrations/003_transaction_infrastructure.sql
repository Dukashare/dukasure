-- 003_transaction_infrastructure.sql
-- Trusted transaction foundation: payments, ledger, escrow, disputes, audit.

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES users(id),
  amount_kes integer NOT NULL CHECK (amount_kes > 0),
  currency text NOT NULL DEFAULT 'KES',
  provider text NOT NULL DEFAULT 'mpesa',
  provider_reference text,
  checkout_request_id text,
  merchant_request_id text,
  status text NOT NULL DEFAULT 'initiated'
    CHECK (status IN ('initiated', 'pending', 'confirmed', 'failed', 'refunded', 'cancelled')),
  idempotency_key text NOT NULL,
  request_hash text NOT NULL,
  callback_payload jsonb,
  confirmed_at timestamptz,
  failed_at timestamptz,
  failure_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS payments_order_idx ON payments (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_buyer_idx ON payments (buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS payments_checkout_idx ON payments (checkout_request_id);
CREATE INDEX IF NOT EXISTS payments_status_idx ON payments (status, created_at DESC);

CREATE TABLE IF NOT EXISTS ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id),
  payment_id uuid REFERENCES payments(id),
  entry_type text NOT NULL CHECK (entry_type IN ('debit', 'credit')),
  account text NOT NULL CHECK (account IN ('buyer_funds', 'escrow_hold', 'vendor_payable', 'platform_fee', 'refund')),
  amount_kes integer NOT NULL CHECK (amount_kes > 0),
  description text NOT NULL,
  idempotency_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS ledger_order_idx ON ledger_entries (order_id, created_at);
CREATE INDEX IF NOT EXISTS ledger_payment_idx ON ledger_entries (payment_id, created_at);

CREATE TABLE IF NOT EXISTS escrow_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES payments(id),
  amount_kes integer NOT NULL CHECK (amount_kes > 0),
  status text NOT NULL DEFAULT 'held'
    CHECK (status IN ('held', 'released', 'refunded', 'frozen')),
  held_at timestamptz NOT NULL DEFAULT now(),
  released_at timestamptz,
  refunded_at timestamptz,
  frozen_at timestamptz,
  release_deadline timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS escrow_status_idx ON escrow_holds (status, release_deadline);

CREATE TABLE IF NOT EXISTS disputes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  opened_by uuid NOT NULL REFERENCES users(id),
  reason text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'under_review', 'resolved_release', 'resolved_refund', 'closed')),
  evidence jsonb NOT NULL DEFAULT '[]'::jsonb,
  resolution_note text,
  resolved_by uuid REFERENCES users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS disputes_order_idx ON disputes (order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS disputes_status_idx ON disputes (status, created_at DESC);

CREATE TABLE IF NOT EXISTS audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES users(id),
  actor_role text,
  entity_type text NOT NULL,
  entity_id uuid,
  action text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_address text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_entity_idx ON audit_events (entity_type, entity_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_actor_idx ON audit_events (actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_action_idx ON audit_events (action, created_at DESC);
