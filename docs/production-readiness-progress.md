# Production readiness progress

Audit date: 2026-12-17. Status terms: COMPLETE means evidence exists for the scoped task; PARTIAL means some implementation exists but acceptance is incomplete; BLOCKED means external access or unimplemented functionality prevents verification; NOT STARTED means no implementation/evidence found. No aggregate completion percentage is reported.

| Task | Status | Priority | Evidence | Files changed in this pass | Tests executed | Remaining dependencies |
|---|---|---:|---|---|---|---|
| Source architecture and route audit | PARTIAL | P1 | Inspected frontend/backend route tree, migrations, AI, payment lifecycle, deployment. Findings in production audit. | `docs/production-readiness-audit.md` | Source inspection | Full browser and production environment review. |
| Authentication/security | PARTIAL | P0 | Firebase revocation checked in `verifyIdToken`; operations role gates; buyer ownership predicates. No integration tests. | `backend/src/app.ts` | Backend tests/build | Firebase project controls, shared rate limiter, cross-account tests, callback URL logging policy. |
| Financial integrity | BLOCKED | P0 | STK initiation and transactional callback exist; successful callback now synchronizes order escrow state; delivery/release/resolution return 503; no refund/payout; ledger not double-entry. | `backend/src/routes/payments.ts`, `backend/src/lib/daraja.ts`, `backend/src/db/migrations/010_payment_checkout_uniqueness.sql` | Backend helper tests/build; no PostgreSQL transaction test | Safaricom credentials and reconciliation capability; implementation/review of ledger, payout, refund, delivery. |
| Database deployment | PARTIAL | P1 | Migration runner uses advisory lock; API no longer runs migrations at boot; checkout request unique index added. | `backend/src/server.ts`, migration 010 | Backend build | PostgreSQL staging snapshot and duplicate precheck; backup/restore exercise. |
| Provider request handling | PARTIAL | P1 | Daraja requests now have bounded timeouts and schema checks; unknown STK remains non-retryable. | `backend/src/lib/daraja.ts` | Backend tests/build | Daraja sandbox, callback race/timeout/reconciliation tests. |
| AI integration | PARTIAL | P1 | Cohere server-side v2 client, allowlisted tools, ownership checks and FTS retrieval. No live key/database. | `docs/ai-production-readiness.md` | 14 backend tests include only two AI guardrail tests | Cohere key, DB security tests, cost/latency controls, full provider test suite. |
| Buyer/vendor/admin journeys | PARTIAL | P1 | Catalogue/order/vendor/admin endpoints exist; multiple financial/admin flows unavailable; some lists unbounded. | `docs/production-readiness-audit.md` | No e2e tests | Product/business decisions, endpoint completion, browser E2E and role fixtures. |
| External notifications | NOT STARTED | P2 | Database notification inbox exists; no SMS/email/push delivery adapter. | `docs/monitoring-and-incident-response.md` | None | Provider contracts, templates, idempotent outbox/worker and delivery receipts. |
| Build and current test suite | COMPLETE | P1 | Backend 14 tests, frontend 1 test, both builds passed. Build warning recorded. | `docs/testing-and-qa.md` | Executed 2026-12-17 | Add integration, E2E, accessibility and CI release gates. |
| Render deployment | PARTIAL | P1 | Blueprint has predeploy migration, start command and DB health check; no live deploy observed. | `backend/src/server.ts`, `render.yaml` unchanged | Build only | Render account/env, backup settings, deployment smoke test and rollback exercise. |
| Observability and recovery | PARTIAL | P2 | Request IDs and sanitized API error logs added; no monitoring/alert integrations or restore evidence. | `backend/src/app.ts`, `backend/src/server.ts` | Backend build | Monitoring vendor, alert ownership, backup restore and incident drills. |
| Legal/business launch signoff | BLOCKED | P0 | No legal/privacy/policy signoff evidence in repository. | `docs/production-launch-checklist.md` | Not applicable | Qualified legal review, business owners, customer support and Safaricom/operations approvals. |

## Verification record

- `npm --prefix backend test`: 14 passed, 0 failed.
- `npm test`: 1 passed, 0 failed.
- `npm --prefix backend run build`: passed.
- `npm run build`: passed with Vite `INEFFECTIVE_DYNAMIC_IMPORT` warning for `src/lib/api.ts`.
- PostgreSQL, Firebase, Daraja, Cohere, Render, browser, backup restoration and real user journeys: not run.

## Recommendation

**NO-GO for production real-money launch.** Resolve P0 payment, ledger, callback trust/reconciliation and missing payout/refund/delivery/dispute operations; then complete integration tests and externally approved deployment/recovery checks.
