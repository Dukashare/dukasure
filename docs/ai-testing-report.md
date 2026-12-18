# DUKASURE AI testing report

**Scope:** local code tests only. No live Cohere, staging PostgreSQL, Firebase, browser or end-to-end test was run.

## Follow-up tests added

- Every advertised Cohere tool declares a required field for strict tool mode.
- AI tool allowlist has private read tools but no order/financial mutation or support-ticket creation tool.
- Malformed arguments to `get_my_orders` are rejected before authorization/data lookup.

## Verification status matrix

| Area | Status | Evidence |
|---|---|---|
| Cohere connectivity / invalid response / rate limit / outage | NOT RUN | No provider credentials/test call. SDK retries once and has timeout; behavior not integration-tested. |
| Tool schema and read-only boundary | COMPLETE (unit scope) | `ai.tools.test.ts`; compile and test run required after current changes. |
| Product search and comparison | PARTIAL | Source queries PostgreSQL; no DB fixture/integration test. |
| Buyer order/payment lookup and ownership | NOT RUN | Requires PostgreSQL and authenticated identity fixture. |
| Conversation owner/delete behavior | NOT RUN | Requires PostgreSQL routes integration tests. |
| Prompt injection and malformed tool args | PARTIAL | Existing guardrail unit test and malformed `get_my_orders` test; no red-team tool/API integration suite. |
| Streaming/interruption | MISSING | Streaming API is not implemented. |
| Rate limiting | NOT RUN | No API test; limiter is process-local. |
| English/Kiswahili factual responses | NOT RUN | No provider eval set; current model documentation does not list Kiswahili among trained languages. |
| Frontend mobile/accessibility/retry | NOT RUN | No browser automation or screen-reader audit. |

## Reproducibility

Verified in this workspace after the follow-up changes:

- Backend TypeScript build: passed.
- Backend tests: 5 files, 5 suites passed, 0 failed (includes the new tool allowlist/schema unit tests). The runner used Node's built-in test runner with `--import tsx` and test-only `DATABASE_URL` / `FIREBASE_PROJECT_ID` values. Tests did not connect to the placeholder database endpoint.
- Frontend production build: passed. Vite reported an existing ineffective dynamic import warning for `src/lib/api.ts`.
- Frontend tests: 1 file, 1 test passed.

The normal `tsx --test` command could not create its IPC socket in this restricted environment (`EPERM`), so the equivalent Node runner was used. These are code/unit and build checks only; they do not establish an external integration.

Keep mocked provider tests labeled unit tests. They do not demonstrate real Cohere use. Use a dedicated staging Cohere key and database for integration tests; never log prompts containing buyer data or credentials.
