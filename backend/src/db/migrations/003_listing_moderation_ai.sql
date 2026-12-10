-- Human moderation decisions on listings. Doubles as labelled training data for later models.
CREATE TABLE IF NOT EXISTS moderation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  actor_user_id uuid NOT NULL REFERENCES users(id),
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected')),
  reason_code text NOT NULL CHECK (reason_code IN (
    'ok', 'duplicate', 'prohibited_item', 'counterfeit_suspected', 'misleading_price',
    'poor_quality_listing', 'contact_info_in_listing', 'other'
  )),
  note text NOT NULL DEFAULT '',
  ai_check_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS moderation_events_product_idx ON moderation_events (product_id, created_at DESC);

-- Advisory pre-check results. Never changes a listing's status by itself.
CREATE TABLE IF NOT EXISTS ai_listing_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  model_version text NOT NULL,
  risk_score integer NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
  flags jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ai_listing_checks_product_idx ON ai_listing_checks (product_id, created_at DESC);

ALTER TABLE moderation_events
  ADD CONSTRAINT moderation_events_ai_check_fk FOREIGN KEY (ai_check_id) REFERENCES ai_listing_checks(id);
