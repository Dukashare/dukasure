# Product grading data model

Migration: `backend/src/db/migrations/011_product_quality_grading.sql`.

## Schema changes

### `products`

`grading_enabled BOOLEAN NOT NULL DEFAULT false` opts a product into grade-required checkout. Existing rows receive false and remain valid. When the vendor enables grading, the API sets legacy `products.stock` to zero; the previous value is recorded in the grade audit event for inventory allocation review.

### `product_grades`

One row per product-defined grade code. Fields include localized description, integer `price_kes`, nonnegative `stock`, `minimum_order_quantity` 1–100, condition/inclusions/warranty/return terms, optional HTTPS images and evidence reference, status (`pending`, `approved`, `rejected`, `archived`), moderation note and timestamps. `(product_id, grade_code)` is unique. Only approved, in-stock records are returned publicly.

### `order_items`

Adds nullable `product_grade_id` plus `product_grade_name_snapshot`. A composite foreign key ensures a grade belongs to the same product as its order line. Unit price remains the order-time integer snapshot. Existing rows keep null grade fields. The former `(order_id, product_id)` unique constraint is replaced with two partial unique indexes: one for ungraded lines and one for each selected grade, allowing multiple grades of one parent product in a single order while preventing duplicate same-grade lines.

### `product_grade_audit_events`

Append-only event rows record vendor creation/update/deactivation, enable/disable and operations approval/rejection. Payloads record non-sensitive decision/config metadata. Grade audit events are returned with existing operations audit rows.

### `product_grade_policies`

Operations-maintained, version-by-update policy definitions use flexible codes, a localized definition, active/archived status, actor references and timestamps. Policy changes also create an existing `audit_events` record. They guide review and vendor definitions; they do not automatically authenticate products or grade claims.

## Referential and concurrency properties

- Grades reference products with `ON DELETE CASCADE`; order items reference grade/product as a composite key and prevent removing a referenced grade.
- Checkout locks the product first, then grade rows in stable ID order. Vendor reconfiguration locks its product before changing grade rows. This serializes grading enable/disable/configuration with checkout and prevents concurrent overselling of grade stock.
- Order cancellation restores stock to the same source used during reservation (grade or base product).
- Grade and product prices use current integer KES conventions. No floating-point amount is introduced.

## Migration deployment notes

The migration adds a boolean default, new table/indexes and nullable order-item fields, then replaces the existing order-item uniqueness constraint to permit distinct grades per product/order. It preserves existing row data and gives old order items null grade references. The DDL runs transactionally through the current migration runner. Test lock duration and FK/index behavior on a staging-sized database before deployment; do not run against production without the normal migration review and backup procedure.
