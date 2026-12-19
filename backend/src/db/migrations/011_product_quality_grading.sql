-- Optional quality grading. Legacy products remain non-graded by default.
ALTER TABLE products
  ADD COLUMN grading_enabled boolean NOT NULL DEFAULT false;

CREATE TABLE product_grades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  grade_code text NOT NULL CHECK (grade_code ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  grade_name text NOT NULL CHECK (char_length(grade_name) BETWEEN 1 AND 80),
  description jsonb NOT NULL DEFAULT '{}'::jsonb,
  price_kes integer NOT NULL CHECK (price_kes > 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  minimum_order_quantity integer NOT NULL DEFAULT 1 CHECK (minimum_order_quantity BETWEEN 1 AND 100),
  condition_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  included_items jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(included_items) = 'array'),
  warranty_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  return_conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
  images jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(images) = 'array'),
  evidence_reference text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, grade_code),
  UNIQUE (id, product_id)
);

CREATE INDEX product_grades_product_status_idx
  ON product_grades (product_id, status, price_kes)
  WHERE status = 'approved' AND stock > 0;

ALTER TABLE order_items
  ADD COLUMN product_grade_id uuid;

ALTER TABLE order_items
  ADD COLUMN product_grade_name_snapshot text;

ALTER TABLE order_items
  DROP CONSTRAINT order_items_order_id_product_id_key;

ALTER TABLE order_items
  ADD CONSTRAINT order_items_grade_product_fk
    FOREIGN KEY (product_grade_id, product_id)
    REFERENCES product_grades(id, product_id);

CREATE UNIQUE INDEX order_items_legacy_product_unique_idx
  ON order_items (order_id, product_id) WHERE product_grade_id IS NULL;

CREATE UNIQUE INDEX order_items_grade_unique_idx
  ON order_items (order_id, product_id, product_grade_id) WHERE product_grade_id IS NOT NULL;

CREATE INDEX order_items_grade_idx ON order_items (product_grade_id) WHERE product_grade_id IS NOT NULL;

CREATE TABLE product_grade_audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id),
  product_grade_id uuid REFERENCES product_grades(id) ON DELETE SET NULL,
  actor_user_id uuid NOT NULL REFERENCES users(id),
  action text NOT NULL CHECK (action IN ('grade_created', 'grade_updated', 'grade_deactivated', 'grading_enabled', 'grading_disabled', 'grade_approved', 'grade_rejected')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX product_grade_audit_product_idx
  ON product_grade_audit_events (product_id, created_at DESC);

CREATE TABLE product_grade_policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9][a-z0-9_-]{0,39}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 100),
  definition jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_by uuid NOT NULL REFERENCES users(id),
  updated_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX product_grade_policies_status_idx ON product_grade_policies (status, name);
