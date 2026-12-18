# Financial reconciliation operations

**Status: BLOCKED.** The repository has no reconciliation worker, provider query integration, or generated reconciliation report. `payment_callback_inbox` is a durable holding area for callbacks that arrive before a local checkout ID can be matched; it is not reconciliation.

## Required comparison set

For each business date and currency, compare: local payment attempts; unique Daraja CheckoutRequestID, MerchantRequestID and receipt references; provider-confirmed outcomes and amounts; journal batches and account totals; escrow holds and freezes; refund requests/results; payout requests/results; and bank/merchant settlement statements where applicable. Report missing, duplicate, amount-mismatched, state-mismatched and orphan records. Never synthesize missing provider states or adjust amounts from assumptions.

## Safe operational procedure (manual until worker exists)

1. Restrict activity to sandbox while the automated report and controls are absent. For any historic real transaction, use a provider-authorized operations account and preserve an export with retrieval timestamp and source.
2. Freeze any affected local order/escrow from release while the mismatch is investigated; do not change payment status based only on a customer screenshot or initiation response.
3. Match provider records by stable references, amount, currency, phone and time window. Record source evidence and operator in an append-only case record.
4. For a provider-confirmed transaction missing locally, reconcile through a reviewed, idempotent repair operation that posts the complete balanced journal and audit event. Never edit historical ledger rows.
5. For an unknown provider outcome, query provider status and keep the payment blocked from retry/release until resolved. Escalate unresolved/contradictory results to Safaricom and finance operations.
6. Re-run the comparison after a repair; require independent reviewer sign-off and retain report, evidence, decision and timestamps.

## Report fields to implement

Run ID, environment, period, provider export identifier/time, local snapshot time, record counts and totals, unmatched references, amount/state differences, ledger batch imbalance, escrow-vs-ledger difference, refund/payout status mismatch, severity, disposition, assigned operator, reviewer and closure evidence. Read-only detection should be separate from any repair operation.

## Current recovery evidence and gaps

The callback endpoint stores unmatched callbacks with a SHA-256 payload hash and received timestamp and marks them reconciled only after some matched callback processing. No scheduled resolver, Daraja transaction-status query, aggregate balance comparison, alert, manual case workflow, or operational report was found. The current ledger is one-sided, so a balanced-ledger comparison is not possible yet.

## Status

- Automated reconciliation: NOT STARTED.
- Safe manual operations for production: BLOCKED pending provider access, complete balanced ledger and approved runbook owner.
- Staging reconciliation discrepancy test: NOT STARTED.
