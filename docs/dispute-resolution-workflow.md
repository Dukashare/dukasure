# Dispute resolution workflow

**Status: PARTIAL.** Buyer dispute creation and escrow freeze exist. Administrative review, resolution, release/refund execution, evidence handling and notifications are unavailable.

## Implemented path

`POST /disputes/orders/:orderId` is buyer-only. It locks an owned order, requires confirmed payment and an existing held escrow, rejects a second open dispute, inserts reason/description/evidence URLs, freezes escrow, sets order status `disputed`, clears `auto_release_at`, writes an `audit_events` record and commits atomically. The route's audit entry records opening actor and reason. `GET` returns disputes to the buyer, vendor owner or operations.

## Missing controls

`PATCH /disputes/:id` returns 503. There is no evidence upload/retention validation, vendor response submission, `under_review` transition, reviewer assignment, independent authorization, decision record, notification, provider-backed refund or payout, or PostgreSQL race test against release. Automatic release endpoint is also disabled, but if implemented it must lock escrow/order and reject any open/under-review dispute in the same transaction as settlement reservation.

## Required resolution controls

1. Preserve immutable dispute opening and evidence-submission events with actor, timestamp and evidence references; validate access and retention.
2. Operations-only review transitions must be explicit and audited. Capture decision, policy basis, reviewer and any second approver.
3. Lock dispute, order, payment and escrow consistently. Keep funds frozen while open or under review.
4. A release decision must invoke the eligible payout workflow; a refund decision must invoke the provider-backed refund workflow. A decision is not proof funds moved.
5. Resolve only after provider-confirmed financial result and balanced compensating journal posting. Notify buyer and vendor from durable outbox events.
6. Test concurrent open-dispute vs release, duplicate resolution, provider unknown/failure, and notification retry. Require idempotency and no direct editing of old journal rows.

## Status by requirement

- Dispute creation: PARTIAL (buyer path implemented; business policy breadth unverified).
- Evidence submission: PARTIAL (initial URL list only).
- Escrow freeze: PARTIAL (atomic status update for held escrow).
- Admin investigation and decision: NOT STARTED.
- Authorized refund or release: BLOCKED by absent provider workflows.
- Ledger/audit completeness: PARTIAL (opening audit exists; no balanced financial posting or immutable audit enforcement).
- Buyer/vendor notifications: NOT STARTED.
