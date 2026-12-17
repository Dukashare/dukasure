# Testing and QA

## Automated tests actually run (2026-12-17)

- `npm --prefix backend test`: 14 passed, 0 failed. Covers dispute brief/listing checks, callback parsing/matching, and two AI guardrail tests. No route/database transaction integration tests are included.
- `npm test`: 1 passed, 0 failed (order state domain).
- `npm --prefix backend run build`: passed.
- `npm run build`: passed; Vite emitted the existing `INEFFECTIVE_DYNAMIC_IMPORT` warning for `src/lib/api.ts`.
- `git diff --check`: passed.

## Not run / blocked

- PostgreSQL integration tests: no disposable test DB/credentials configured.
- Firebase identity, role/IDOR, revocation and rate-limit tests: no test tenant or route harness.
- Daraja sandbox, duplicate/concurrent callback, timeout reconciliation, refund/payout, delivery OTP, dispute-release race: no provider credentials and several workflows are not implemented.
- Cohere live-provider, invalid key, 429 and outage checks: no Cohere key.
- Browser E2E, accessibility, reduced-motion and responsive checks at 375/390/412 px: no browser test suite was present or run.
- Deployment smoke test, backup restore, load and failure-injection tests: require external services.

## Release gate to build

Add a CI workflow that runs frontend/backend builds and unit tests, starts an isolated PostgreSQL service, applies all migrations, then tests authorization and financial transactions through HTTP routes. Add deterministic mocked provider adapters for ordinary tests and separately credentialed sandbox test jobs. Do not count mocks as provider verification.
