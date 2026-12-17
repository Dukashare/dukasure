# DUKASURE AI refinement progress

Audit date: 2026-12-17. This report is based on repository inspection and commands run in this workspace; it does not imply a live deployment or database was available.

## Baseline audit

| Component | Status | Evidence and weakness | Priority | Action taken | Verification |
|---|---|---|---|---|---|
| Cohere integration | Implemented but unverified | `backend/src/modules/ai/ai.service.ts` uses Cohere v2 chat and tool calls. No live Cohere call was made. | P1 | Reused one server-side client, configured a 30-second timeout, removed duplicate generation path. | Backend build passes; provider/model availability still needs deployment credentials. |
| Tool validation and allowlist | Partially implemented | `ai.tools.ts` defines a fixed tool set and strict Zod schemas; private order queries include `buyer_id`. Current catalogue schema has no implemented variant/MOQ fields. | P0/P1 | Removed fabricated empty variants and MOQ 1 from product details. | Backend tests/build pass; live DB unavailable. |
| Authentication and conversation isolation | Partially implemented | Conversation lookups enforce user or guest owner. Optional auth previously treated invalid credentials as anonymous. | P0 | Invalid or malformed supplied bearer credentials now return 401. | Backend tests/build pass; Firebase/DB isolation integration not run. |
| Payment and order truth | Partially implemented | Tools read PostgreSQL order/payment status; no AI tool mutates payment or escrow. Existing payment routes are authoritative. | P0 | Preserved read-only transaction tools. | No live transaction scenarios executed. |
| Retrieval / policy | Partially implemented | PostgreSQL full-text retrieval and seeded knowledge documents exist. Some documents describe workflows that require deployment configuration; there is no version/effective-date metadata. | P1 | Documented FTS-only implementation; no embeddings are justified by the current simple corpus. | Database retrieval unverified. |
| Streaming | Broken | The route returned completed text as fake word-by-word SSE, after running a separate second model request. | P1 | Removed SSE negotiation and the second generation; client uses one persisted JSON response. | Backend/frontend builds pass; stream is no longer advertised. |
| Persistence and context | Partially implemented | Messages are persisted and context is capped at 12; current message had also been included in history and sent separately. | P1 | Filtered the current message from prior history and removed client-controlled page text from the model prompt. | Backend tests/build pass; DB integration not run. |
| Support escalation | Partially implemented | Escalation creates a DB ticket; authenticated order references are ownership checked. Guest tickets can be created without contact details and there is no operator UI in this feature. | P1 | No unsupported support workflow claims added. | DB integration unverified. |
| UI / accessibility | Partially implemented | Responsive full-screen mobile panel, labels and live region exist. No feedback UI/history pagination; no explicit keyboard focus trap or reduced-motion handling. | P2 | Kept current interaction scope; removed client-side stream parser. | Browser/device checks not run. |
| Security / secrets | Implemented but unverified | Cohere key is configured server-side; parameterized SQL and React text rendering are used. Firebase Admin credential filenames are gitignored. No automated security suite covers cross-user isolation or prompt injection. | P0 | Rejected invalid optional auth credentials; tool failures no longer pass raw exception messages to model. | Security tests and production secret scan not run. |
| Monitoring / cost | Missing | Usage is stored when returned, but no latency/failure dashboards or per-user cost accounting exist. Rate limit is process-local. | P2 | No performance claims made. | Requires deployed telemetry. |

## Work completed in this refinement

- Reused a singleton Cohere v2 client with a 30-second configured SDK timeout.
- Prevented duplicate inclusion of the latest user message in the Cohere context.
- Removed fake SSE delivery and the second model call; the client now consumes one authoritative JSON response.
- Made optional authentication reject malformed or invalid supplied bearer credentials.
- Replaced model-visible raw tool exception messages with a generic tool failure.

## Verification record

- `npm --prefix backend test`: 14 tests passed after running with the required local IPC permission.
- `npm test`: 1 frontend domain test passed.
- `npm --prefix backend run build`: passed.
- `npm run build`: passed. Vite emitted an existing `INEFFECTIVE_DYNAMIC_IMPORT` warning for `src/lib/api.ts`.
- Database migration, live provider/database checks, browser/device checks and end-to-end transaction scenarios: not run.
- No completion percentage is reported because acceptance criteria have not been fully verified.

## Remaining priorities

1. P0: run authorization/isolation tests against a disposable PostgreSQL database and verify payment status scenarios against actual persisted state.
2. P1: add truthful variant/MOQ data only after catalogue schema and listing APIs support those fields; add provider and tool integration coverage.
3. P1: decide whether to implement native Cohere streaming with streamed tool-call transitions; current API intentionally returns a normal JSON response.
4. P2: add pagination, keyboard focus management, motion preferences, and support operator handling.
5. P2: collect latency, model usage, provider failures, and per-user abuse metrics; replace process-local rate limiting for multi-instance deployments.
