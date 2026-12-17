-- A Daraja checkout request must identify at most one local payment.
-- The migration intentionally fails if existing data violates this invariant;
-- resolve duplicates through payment reconciliation before retrying deployment.
CREATE UNIQUE INDEX payments_checkout_request_unique_idx
  ON payments (checkout_request_id)
  WHERE checkout_request_id IS NOT NULL;
