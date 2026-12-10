-- 004_delivery_and_auto_release.sql
-- Delivery OTP, buyer confirmation, and auto-release support.

ALTER TABLE orders
  ADD COLUMN delivery_otp_hash text,
  ADD COLUMN delivery_otp_expires_at timestamptz,
  ADD COLUMN delivery_confirmed_at timestamptz,
  ADD COLUMN auto_release_at timestamptz;

CREATE INDEX orders_auto_release_idx ON orders (auto_release_at) WHERE auto_release_at IS NOT NULL AND order_status NOT IN ('cancelled', 'disputed', 'completed');
