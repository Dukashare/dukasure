# Product grading API

All paths are under `/api/v1`.

## Public catalogue

`GET /products?category=&limit=` retains its existing response and adds optional product fields:

- `gradingEnabled: boolean`
- `qualityGrades: []` with approved, in-stock grade fields (`id`, `code`, `name`, localized details, `priceKes`, `stock`, `minimumOrderQuantity`, inclusions, warranty/return text and images).

For legacy products these fields are false/empty and the original `priceKes`/`stock` remain authoritative. Public responses omit moderation and evidence data.

## Vendor operations

`GET /vendors/products` adds `gradingEnabled` and `qualityGrades`, including each grade's status/moderation note for vendor management.

`PUT /vendors/products/:id/grades` (vendor role, owner-checked) accepts:

```json
{
  "enabled": true,
  "grades": [{
    "code": "grade-a",
    "name": "Grade A",
    "description": { "en": "...", "sw": "..." },
    "priceKes": 7000,
    "stock": 12,
    "minimumOrderQuantity": 2,
    "conditionDetails": { "en": "...", "sw": "..." },
    "includedItems": ["..."],
    "warrantyDetails": { "en": "...", "sw": "..." },
    "returnConditions": { "en": "...", "sw": "..." },
    "images": ["https://..."],
    "evidenceReference": "https://..."
  }]
}
```

At most eight grade definitions are accepted. Codes are unique per product; prices, stock, MOQ, URL protocols, copy and unsupported claims are validated. Updating a grade returns it to pending review. Omitting a grade archives it. `enabled: true` requires at least one grade. Disabling archives omitted grades and sets grading off; base stock must be set separately before legacy sales resume.

## Operations moderation

- `GET /moderation/product-grades`: operations-only pending grade queue, including submitted evidence reference.
- `PATCH /moderation/product-grades/:gradeId`: operations-only `{ "decision": "approved" | "rejected", "note": "..." }`. Every decision requires a moderation note of at least eight characters. State change and audit event are atomic.
- `GET /moderation/product-grade-policies`: operations-only list of active and archived grading definitions.
- `PUT /moderation/product-grade-policies/:code`: create or update a localized policy definition with `{ "name": "...", "definition": { "en": "...", "sw": "..." }, "status": "active" | "archived" }`. The change is recorded in `audit_events`.

## Checkout

The existing `POST /orders` contract is backward-compatible. Order items may include `gradeId`:

```json
{ "items": [{ "productId": "uuid", "gradeId": "uuid", "quantity": 2 }], "address": {} }
```

The server ignores client prices and derives grade price, MOQ, stock and product association from locked database rows. A graded product requires an approved `gradeId`; an ungraded product rejects a grade ID. `GET /orders` line entries add optional `gradeId` and `gradeName` while retaining the existing product ID/quantity/unit price fields. Idempotency hashes include grade selections.

Existing payment and escrow endpoints consume the backend-calculated `orders.amount_kes`; they were not changed.
