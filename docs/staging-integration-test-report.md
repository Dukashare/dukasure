# Staging financial integration test report

**Status: NOT STARTED — no staging integration evidence supplied or generated.** No dedicated staging database or Daraja sandbox credentials were used for this audit. Unit tests and build checks do not establish provider integration.

## Coverage requested

| Scenario | Status | Evidence / blocker |
|---|---|---|
| Successful checkout | NOT STARTED | Requires isolated staging DB and Daraja sandbox callback. |
| Failed payment | NOT STARTED | Same; verify provider failure callback. |
| Cancelled payment | NOT STARTED | Same; distinguish customer cancellation callback from timeout. |
| Delayed callback | NOT STARTED | No DB integration harness. |
| Duplicate callback | PARTIAL (source guard only) | Callback checks existing terminal state; concurrent DB/provider test absent. |
| Unknown payment outcome | PARTIAL (source guard only) | Initiation exception stays `initiated`; no provider status query/recovery test. |
| Duplicate payment prevention | PARTIAL (source guard only) | Active attempt reuse and migration uniqueness; concurrency integration test absent. |
| Escrow funding | PARTIAL (source path only) | Callback inserts escrow; current ledger insertion is one-sided. |
| Delivery confirmation | BLOCKED | Endpoints return 503. |
| Automatic release | BLOCKED | Endpoint returns 503. |
| Dispute freeze | PARTIAL (source path only) | Implemented transaction; no integration/race test. |
| Refund | NOT STARTED | No provider workflow. |
| Vendor payout | NOT STARTED | No provider workflow. |
| Reconciliation discrepancy | NOT STARTED | No report/worker. |
| Concurrent financial operations | NOT STARTED | No PostgreSQL concurrency suite. |

## Test environment requirements

Use a disposable, dedicated PostgreSQL staging database with production-like migrations and no imported live personal/payment data. Configure Daraja sandbox credentials and a publicly reachable HTTPS callback with a dedicated secret. Record environment, test IDs, provider references and sanitized results. Ensure `MPESA_PAYMENTS_ENABLED=true` only in this isolated staging service after credentials and callback are verified. Do not use mocked success as evidence of provider integration. Keep production flag false.

## Acceptance evidence to attach

For each case: test run ID, commit, migration version, environment identifier, sanitized request/response and callback timestamps, DB before/after state, provider transaction query/export, journal balance, escrow/refund/payout state and operator. For concurrency cases include competing request IDs and final invariant queries. Sandbox completion must be labeled sandbox and cannot be called live-money verification.

## Current verification

Repository inspection only. No live or sandbox provider call, database transaction, migration or staging test was run for this report. Any local unit/build checks appear in the completion response and do not change this report's status.
