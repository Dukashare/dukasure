# Payment and escrow integrity

## Current lifecycle

1. Buyer creates an unpaid order. Product rows are locked and stock is reserved in one database transaction. Order creation is idempotent by buyer/key.
2. STK initiation inserts an `initiated` payment row under an order lock before calling Daraja. A repeated active payment is reused. An uncertain HTTP result remains `initiated`; the endpoint warns against retrying blindly.
3. Callback processing checks the URL token, parses a Zod schema, locks payment and order, compares merchant ID, amount, and phone on success, and updates payment/order, escrow hold, ledger entry, and audit row in one transaction. Duplicate success callbacks are short-circuited. Unmatched callbacks are kept in an inbox.
4. Delivery confirmation, automatic escrow release, refund, payout and dispute resolution are unavailable (503 or no endpoint). No real-money release path is exposed by these routes.
5. STK initiation is now additionally gated by `MPESA_PAYMENTS_ENABLED`, which defaults to `false` and is enforced server-side in `assertDarajaConfigured()`. This is a safety control, not readiness evidence; leave it false in production.

## Critical gaps

| Status / priority | Finding | Evidence | Required closure |
|---|---|---|---|
| PARTIAL · P0 | Callback bearer token appears in callback URL query; it is not a Safaricom cryptographic signature. | `backend/src/lib/daraja.ts`, `backend/src/routes/payments.ts` | Confirm supported Daraja validation with Safaricom, restrict and redact callback URLs, rotate token, reconcile every confirmed payment against provider records. |
| PARTIAL · P0 | Timeout before STK response leaves no checkout ID. Inbox retains unmatched callback but no automated resolver exists. | `payments.ts`, `007_payment_callback_inbox.sql` | Implement an operations reconciliation queue and provider transaction-status query; no second charge before resolution. |
| PARTIAL · P0 | Ledger posts only escrow credit, not balanced debit/credit journal entries. | callback transaction in `payments.ts`; `003_transaction_infrastructure.sql` | Define balanced journal batches, account ownership and constraints; reconcile totals to provider and escrow holds. |
| BLOCKED · P0 | No provider-backed refund or vendor settlement/payout workflow. | `backend/src/routes/disputes.ts`, `backend/src/routes/orders.ts` | Do not accept production funds until tested provider refund/payout and failure/retry state machines exist. |
| BLOCKED · P0 | Delivery OTP generation, attempt/expiry/replay checks and buyer confirmation are not implemented. | `orders.ts` endpoints return 503; migration has unused OTP hash columns. | Implement OTP generator, hashed storage, short expiry, attempt lockout, atomic use-once confirmation and tests. |
| BLOCKED · P0 | Auto-release and dispute freeze/resolution are not end-to-end operational. Dispute initiation freezes an existing held escrow transactionally, but no release worker exists. | `disputes.ts`, `orders.ts` | Add worker using row locks/`SKIP LOCKED`, active-dispute check, immutable event, balanced postings, idempotent payout, and race tests. |
| PARTIAL · P1 | An unexpired pending/initiated payment blocks cancellation indefinitely if callback never arrives. | `orders.ts` cancel checks active payment; no timeout/reconciliation worker. | Resolve payment with provider status; only release reservation after authoritative terminal state and safe inventory transition. |
| COMPLETE IN SOURCE · UNVERIFIED · P1 | Callback updates payment/order/escrow/ledger/audit atomically and uses idempotency keys; success validates amount and payer phone. | `payments.ts`, `darajaCallback.ts` | Verify against real PostgreSQL concurrency tests and Daraja sandbox, including conflicting callbacks and amount mismatch. |

## Safe operating stance

Keep `MPESA_PAYMENTS_ENABLED=false` in production and use Daraja sandbox only until the P0 gaps close. A successful STK initiation is not payment confirmation. A callback must match a persisted payment and order; an unmatched callback is not confirmation. Never instruct a buyer to repeat an unresolved payment. No code path should mark escrow released until an authorized provider payout is confirmed and reconciled.

## Required transaction test matrix

Not yet covered by PostgreSQL integration tests: success, provider rejection, delayed callback, callback before checkout-ID persistence, duplicate and conflicting callbacks, same receipt replay, concurrent callbacks, concurrent dispute/release, refund, payout failure, OTP replay/expiry/attempt exhaustion, and reconciliation mismatch. Current unit tests only cover pure callback parsing/matching helpers.
