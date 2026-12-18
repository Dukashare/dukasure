# DUKASURE AI monitoring

**Status: PARTIAL.** The API persists Cohere billed input/output token counts on assistant messages and tool names in metadata. It does not provide a metrics pipeline, dashboard, alerting, estimated cost, or completion/escalation funnel.

## Current signals

- Chat request rate limit: `AI_RATE_LIMIT` per minute, enforced in process memory.
- Assistant message `token_usage`: Cohere billed input/output token counts when present.
- Assistant `tool_name` and tool-call names: stored with messages.
- Provider exceptions: generic server log line; raw message and key are not logged.
- Operations-only health endpoint: whether a key is configured and configured model names; it is not a provider health check.

## Metrics to add

Emit structured, low-cardinality events for request count/outcome, route latency, model ID, input/output tokens, estimated cost using versioned price configuration, tool name/outcome/latency, rate-limit rejection, fallback, support escalation, user feedback, and conversation completion. Use request/conversation pseudonymous identifiers only where needed. Never emit raw message content, order IDs, phone numbers, addresses, payment references, auth tokens, or API keys.

Add alerts for repeated provider 429/5xx/timeouts, tool DB errors, high fallback rate, unusual per-user request volume, spend/budget threshold, and rising escalation/negative feedback. Use shared/distributed rate limiting across Render instances and a spend ceiling; process-local Express limits do not protect horizontally scaled deployments.

## Estimated pricing note

Cohere's current Command A model page lists $2.50 per million input tokens and $10 per million output tokens. Treat this as a dated estimate only; validate account-specific prices and update a versioned price table before displaying cost. [Cohere model pricing](https://docs.cohere.com/docs/command-a).

No monitoring dashboard or alert is currently verified. Avoid using AI message content as an analytics event dimension.
