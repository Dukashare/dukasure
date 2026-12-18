# DUKASURE AI follow-up progress

**Updated:** 2026-12-18  
**Assessment:** NO-GO for production until deployment dependencies and security/integration evidence are closed. AI remains read-only for financial and order operations.

| Priority | Requirement | Status | Evidence / next step |
|---|---|---|---|
| P0 | Cohere API security and use | PARTIAL | Server-only key, V2 client, timeout and retry; no live call. Verify staging key/model/quota. |
| P0 | Tool authorization and schema | PARTIAL | Buyer owner predicates, Zod strict parsing, no mutation tools. Fixed strict mode schemas; new unit tests. Run DB/API isolation and injection tests. |
| P0 | Live catalogue facts | PARTIAL | PostgreSQL reads with approved/verified filters and new price/stock filters. No integration fixture; MOQ/variants missing. |
| P0 | Order/payment status accuracy | PARTIAL | Reads persisted owner-scoped rows; provider reconciliation and staging data parity unverified. |
| P0 | Conversation privacy | PARTIAL | Ownership checks and hard delete now present. Guest IDs are caller-supplied; no retention expiry. Add isolation/deletion DB tests. |
| P0 | Failure behavior | PARTIAL | Generic 503, configured timeout/retry and UI retry action. No tests for 429, malformed provider payloads, DB outage or partial stream. |
| P1 | Product discovery | PARTIAL | Search/detail/compare; category, price range, stock, ranking. MOQ/bulk pricing absent, recommendation relevance needs evaluation. |
| P1 | Approved knowledge retrieval | PARTIAL | PostgreSQL English FTS, seeded FAQ/policy. No owner approval, version, effective date, terms/privacy coverage or Kiswahili search. |
| P1 | Conversation quality and support | PARTIAL | Bounded context, reset/delete, support escalation route. No conversation list UI, response feedback UI, retention controls or escalation SLA. |
| P1 | Monitoring and spend | BLOCKED | Token counts stored; latency, estimated cost, dashboards, budgets, alerts and distributed throttling missing. |
| P1 | Staging tests | NOT STARTED | No staging credentials/database/test report evidence. |
| P2 | Streaming and richer UI | NOT STARTED | JSON response is intentional; true tool-aware streaming and accessibility/browser audit deferred. |
| P2 | Vendor/admin assistants | NOT STARTED | Explicitly out of scope until buyer-facing security is verified. |

## Files changed in this follow-up

- `backend/src/modules/ai/ai.tools.ts`: valid required fields for strict mode, min/max price and stock filters, remove support-ticket mutation from model tool allowlist.
- `backend/src/modules/ai/ai.routes.ts`: physical conversation deletion under owner predicate.
- `backend/src/modules/ai/ai.service.ts`: align tool execution interface with read-only tools.
- `src/components/ai/AIAssistant.tsx`: retry-last-message control.
- `backend/src/modules/ai/ai.tools.test.ts`: strict schema, read-only allowlist and malformed-argument unit checks.
- `docs/ai-followup-audit.md`, `ai-architecture.md`, `ai-tool-security.md`, `ai-knowledge-base.md`, `ai-testing-report.md`, `ai-monitoring.md`, `ai-production-readiness.md`.

## Required before GO

1. Pass release build and unit suite.
2. Run staging Cohere + disposable PostgreSQL integration cases, with Firebase buyer A/B identities and provider outage simulations.
3. Validate tool schema against the actual configured model with Cohere, not only SDK types.
4. Review and version policy corpus; test English and Kiswahili retrieval/responses.
5. Add distributed rate limiting, telemetry/cost controls, alerting and retention ownership.
6. Complete browser, keyboard and screen-reader checks.

No financial or order mutation tool should be introduced as part of these follow-ups.
