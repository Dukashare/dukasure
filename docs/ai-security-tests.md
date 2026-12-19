# DUKASURE AI security tests

Automated coverage lives in the backend AI module tests:

- `ai.guardrails.test.ts`: English/Kiswahili scope classification, explicit support intent, credential denial, and prompt-value redaction.
- `ai.prompts.test.ts`: server role context, marketplace-only instructions, English/Kiswahili support, prompt-injection boundaries, and transactional restrictions.
- `ai.tools.test.ts`: required strict-tool arguments, Cohere schema constraints, guest/buyer/vendor/operations tool separation, approved product discovery/comparison, unavailable product handling, denied financial/admin mutations, explicit support gating, malformed arguments, and buyer/vendor owner scoping.
- `ai.service.test.ts`: out-of-scope and credential requests return before a Cohere call.
- `ai.routes.test.ts`: provider configuration failures return HTTP 503 without leaking provider details, while preserving the conversation message.
- `ai.retrieval.test.ts`: Kiswahili marketplace terms expand to alternative approved English knowledge-search terms.

Private data protection is enforced in SQL as well as tool visibility: buyer order queries use the authenticated buyer ID, vendor reads use the authenticated vendor owner ID, and support tickets validate conversation and optional order ownership. Vendor order tool results omit buyer identity fields.

These are unit tests, not a live PostgreSQL/Cohere integration or a penetration test. The tests do not claim to verify provider availability, migration execution on production, or every cross-account query against a populated database. Those checks require a controlled staging database and a valid Cohere credential.
