# DUKASURE AI production readiness

## Decision: NO-GO

Code changes improve tool schema validity, discovery filters, conversation deletion and UI retry. They do not demonstrate deployed Cohere connectivity, live database correctness, private-data isolation, Kiswahili quality, or operational cost controls.

## Acceptance status

| Criterion | Status | Evidence / blocker |
|---|---|---|
| Cohere v2 integration | PARTIAL | Correct SDK path and documented model ID; no live integration test or deployment configuration inspection. |
| Real product catalogue | PARTIAL | Queries current PostgreSQL approved listings; no staging DB test. No MOQ/variant/bulk-tier fields. |
| Only buyer-owned order access | PARTIAL | Role and `buyer_id` predicates are in code; no cross-user integration tests. |
| Verified payment/order status | PARTIAL | Uses persisted marketplace records; no provider reconciliation and no staging scenarios. |
| Approved policies | PARTIAL | Seeded English FTS corpus; approval/version/effective date and coverage gaps remain. |
| Unauthorized tool execution prevention | PARTIAL | Fixed allowlist, strict arguments, read-only tools, and new unit tests; no API red-team/integration suite. |
| Conversation privacy | PARTIAL | Owner checks and hard-delete endpoint; guest ID is caller supplied; no retention expiry and isolation tests. |
| English and Kiswahili | PARTIAL | Prompt requests user language; Cohere docs don't list Kiswahili among Command A trained languages and no Kiswahili eval exists. |
| Failure recovery | PARTIAL | Timeout/retry configured and generic 503; no provider 429/invalid response/DB outage/stream interruption tests. |
| Monitoring and cost | BLOCKED | Token counts persisted; no estimated cost, dashboard, budget, alerts, or distributed rate limiter. |
| Application integration | PARTIAL | Current React widget calls current API and offers product/order links; browser/device accessibility test absent. |

## Deployment requirements

1. Run tests and build on the release commit; stage the exact migration set and verify migrations on a disposable database.
2. Use a server-side Cohere key only. Confirm configured model is `command-a-03-2025` or separately verify the chosen override, account access, quotas, and spend limit.
3. Run real Cohere plus PostgreSQL integration tests for tool calls, buyer isolation, current product/order/payment records, errors and rate limits. Label mocked tests as unit only.
4. Verify policy copy with owners and add approval/version/effective dates; test English and Kiswahili retrieval and response expectations.
5. Configure distributed rate limits, redacted telemetry, latency/token/cost monitoring, alerts, retention/deletion operations and support ownership.
6. Keep AI read-only for all financial and order actions. Do not add refund, payout, release or dispute-decision tools.

## Dependencies

Staging Cohere credentials and quota; isolated PostgreSQL database; Firebase test identity; approved policy owners/content; external monitoring and shared limiter; browser test environment and accessibility review.

See [follow-up audit](ai-followup-audit.md), [tool security](ai-tool-security.md), [testing report](ai-testing-report.md), and [monitoring](ai-monitoring.md).
