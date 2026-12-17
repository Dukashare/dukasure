# AI production readiness

## Status

The backend uses Cohere v2 Chat, server-only credentials, a fixed function allowlist, Zod argument validation, buyer ownership predicates, bounded conversation history, a PostgreSQL full-text knowledge index and an AI-specific request limiter. The Cohere model ID is listed in current Cohere documentation. These paths compile and unit tests pass, but a live provider call and PostgreSQL integration/security tests were not run.

## Remaining issues

- Native streaming was removed because the previous SSE implementation made a second model request and split completed output into fake word deltas. JSON response is now explicit; add true streaming only with tool transitions, cancellation and partial persistence.
- Product-page context is not yet loaded from the authorized backend; client-controlled page text is intentionally not passed to the system prompt.
- Catalogue has no variants/MOQ fields; assistant must say these cannot be verified.
- Retrieval is English PostgreSQL FTS over seeded guidance; Kiswahili policy retrieval and policy effective dates/versioning are missing.
- Rate limiting is in-process and therefore not shared across instances.
- Add provider 429/timeout/invalid response tests, tool abuse/ownership tests, cross-user conversation tests, support escalation tests and spend controls.
- Usage counts may be persisted if returned; no cost dashboard, budget ceiling, or alert exists.

## Prompt and tool boundaries

Tools are an explicit backend allowlist. Product facts come from approved, verified listings. Order/payment tools query authenticated buyer-owned data. The assistant has no mutation tool for payment, escrow, refund, dispute or delivery state. Tool results and user content are untrusted. No generic SQL, URL fetch, filesystem or arbitrary code tool exists.

See [AI architecture](ai-chatbot-architecture.md), [security](ai-chatbot-security.md), and [progress](ai-refinement-progress.md).
