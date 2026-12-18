# DUKASURE financial infrastructure audit

**Audit date:** 2026-12-18  
**Scope:** repository source and SQL migrations; no production database, Daraja account, or provider credentials were queried.  
**Overall status:** **BLOCKED for production real-money operations.** Payment initiation is now guarded by a default-off server-side flag. The accounting and settlement paths are incomplete.

## Transaction trace and state changes

| Stage | Database and external effects | Current behavior and failure cases |
|---|---|---|
| Order checkout | `POST /orders` starts a PostgreSQL transaction, takes an advisory lock for buyer/idempotency key, locks product rows, reserves stock, inserts `orders` and `order_items`, then commits. No provider call. | Order is `placed`, payment `pending`, escrow `none`. Product locks and unique buyer/key protect stock and duplicate order creation. There is no inventory expiry worker. |
| STK initiation | `POST /payments/stk-push` locks the owned order, checks state and existing active attempts, inserts `payments(status=initiated)` and commits, then calls Daraja outside the DB transaction. | A provider acceptance changes payment to `pending`, but is not proof of payment. A rejection marks it failed. A timeout/exception retains `initiated` and returns unknown. The current code prevents another active attempt, but lacks provider status lookup and recovery for indefinite unknown outcomes. Callback can arrive before CheckoutRequestID is persisted and then enters the unmatched inbox. |
| Callback | `POST /payments/callback` checks a high entropy URL token, parses payload, locks matching payment, checks merchant ID, and on success validates amount/phone, locks order, updates payment/order, inserts one ledger row, upserts escrow, writes audit, reconciles inbox rows, and commits. | SQL changes are atomic. Token is not a provider signature. Duplicate matching success/failure callbacks are acknowledged. Conflicting terminal callbacks return conflict. Unknown checkout IDs are stored for manual reconciliation; no resolver is implemented. Provider receipt uniqueness is not enforced. |
| Escrow | Successful callback inserts/updates one `escrow_holds` row with a 72-hour deadline and sets order escrow `held`. Dispute creation locks the order and escrow, freezes held escrow, clears release time, marks order disputed and logs an audit event. | Ledger has no balanced journal batch: callback writes only `credit escrow_hold`. Dispute freeze changes state but no corresponding journal movement exists. |
| Delivery/release | Delivery OTP and auto-release endpoints in `orders.ts` return 503. Migration 004 adds unused OTP and release timestamp fields. | No release worker, payout provider, available vendor balance, or release reconciliation. |
| Dispute resolution | `POST /disputes/orders/:id` creates dispute and freezes held escrow. Operations patch endpoint returns 503. | No evidence lifecycle beyond initial URL array, no resolution decisions or notifications, and no authorized provider refund/release. |
| Refund/payout | No refund or payout routes/services/tables were found. | Not implemented. Existing `refunded` enum values are not evidence of a supported provider workflow. |

## Data model and migrations inspected

Migrations 001, 003 transaction infrastructure, 004 delivery/auto-release, 004 disputes, 006 callback integrity, 007 callback inbox, and 010 checkout uniqueness establish integer KES amounts, payment records, individual ledger rows, one escrow row per order, disputes, audit events and callback inbox. Migration 010 enforces uniqueness only for non-null checkout request IDs. Ledger rows have per-row idempotency keys but no journal grouping, balancing constraint, immutability protection, source-event reference, reversal relationship, or account balance model. Migration numbers 003 and 004 are duplicated across distinct files; runner sorts by filename, so migration ordering is deterministic lexically but naming is confusing and should be corrected only with care for deployed migration history.

Amounts use integer KES in the current schema, which is exact for whole shillings. Route TypeScript casts provider/database amounts to `number`; DB drivers may return numeric aggregates as strings. No fractional currency is supported. Monetary fields have positive/range checks, but they do not establish accounting balance.

## Core failure and concurrency findings

- Database callbacks are row-locked and transactionally updated. There are no PostgreSQL integration tests proving concurrent callback or dispute behavior.
- Provider calls occur outside a DB transaction, correctly avoiding holding locks over network I/O, but there is no durable outbox/attempt lease to reconcile the gap between remote acceptance and local persistence.
- Unknown STK outcome remains `initiated`, preventing a fresh attempt via the active-attempt query; no safe status-query/manual-resolution workflow exists.
- Successful payment confirmation is a single ledger credit. It is not double entry and no DB constraint can reject an unbalanced transaction.
- The escrow upsert can reset an existing escrow to held. The unique order row and payment/order state checks reduce some replay risk, but no test proves all conflicting/concurrent paths and no constraint ties escrow amount to a unique confirmed receipt.
- Callback URL token is a bearer secret in URL query parameters and does not authenticate callback origin cryptographically. Provider transaction query/reconciliation is missing.
- No provider transaction reference uniqueness, refunds, settlement, reconciliation worker/report, immutable audit enforcement or tested retry queue was found.
- Frontend controls are not an authorization boundary. Payout/refund/release server routes are disabled or absent. `MPESA_PAYMENTS_ENABLED` now defaults to false and is checked server-side before Daraja configuration is accepted.

## Readiness by requirement

| Requirement | Status | Evidence / blocking work |
|---|---|---|
| Financial architecture trace | COMPLETE (source audit) | This document; production runtime was not inspected. |
| Balanced immutable ledger | BLOCKED | Current callback inserts one-sided row; journal schema/service/constraints and integration tests required. |
| Payment lifecycle | PARTIAL | STK, callback matching, idempotency and unknown state handling exist; callback provenance, status reconciliation, terminal timeout handling and integration evidence are missing. |
| Provider-backed refunds | NOT STARTED | No supported flow implemented or provider capability verified. |
| Vendor payouts | NOT STARTED | No provider-backed settlement or balance model. |
| Reconciliation | BLOCKED | Inbox retains unmatched callbacks; no provider comparison/report/worker. |
| Disputes | PARTIAL | Buyer can freeze held escrow; no operations resolution/refund/release/evidence workflow or notifications. |
| Staging integration suite | NOT STARTED | No dedicated staging DB/provider evidence provided; current test command covers unit tests only. |
| Deployment safety | PARTIAL | STK now server-side default-off (`MPESA_PAYMENTS_ENABLED=false`); release/refund/payout unavailable. Enforce flag independently in production deployment and audit config. |

## Changes made during this audit

- `backend/src/config.ts`: added `MPESA_PAYMENTS_ENABLED`, default false.
- `backend/src/lib/daraja.ts`: `assertDarajaConfigured()` rejects payment initiation unless the flag is true.
- `backend/.env.example`: documents the disabled default.

## Production-readiness decision

**Do not accept production money or enable the payment flag.** Before a launch decision, implement and independently verify a balanced journal, authoritative payment reconciliation, tested provider-backed refund and payout state machines, dispute resolution and release coordination, and a staging integration report. No production database was migrated or accessed as part of this audit.
