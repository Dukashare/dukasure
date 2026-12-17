# DUKASURE AI Testing

## Automated coverage

The backend test script includes deterministic tests under `src/modules/ai/*.test.ts`.

Current tests cover:

- Sensitive request detection
- Prompt redaction

Add test coverage for Cohere provider failures, malformed tool calls, private order ownership, conversation isolation, support escalation, and payment-state explanations before production rollout. Native streaming is not currently implemented.

## Integration testing

Real Cohere verification is opt-in. Set `COHERE_API_KEY` and run the backend with a test Cohere account. Do not commit credentials. Use a development key and the normal provider health endpoint.

The frontend build and backend build are required, along with existing backend and domain tests.
