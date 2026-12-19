# DUKASURE AI Deployment

## Render environment variables

Set these variables on the `dukasure-api` Render service:

- `COHERE_API_KEY`: secret Cohere API key
- `COHERE_CHAT_MODEL`: `command-a-03-2025`
- `COHERE_EMBED_MODEL`: `embed-v5.0-fast`
- `AI_MAX_TOKENS`: `800`
- `AI_TEMPERATURE`: `0.2`
- `AI_RATE_LIMIT`: `20`

Existing database, Firebase, web-origin, delivery, and M-PESA variables remain required.

## Migration

The normal Render `preDeployCommand` runs `npm run migrate`. Migration `009_ai_assistant.sql` creates conversation, support, feedback, and knowledge tables.

## Validation

After deployment:

1. Verify `/api/v1/health`.
2. Sign in and call protected AI chat with a short English message.
3. Verify public product search.
4. Verify another buyer cannot access an order through AI tools.
5. Verify `/api/v1/ai/health` for an operations account.

## 503 troubleshooting

The chat route returns `503` when Cohere is not configured or a provider request fails. Check Render logs for `ai_provider_request_failed`: `reason: "not_configured"` means `COHERE_API_KEY` is absent; a `statusCode` points to a provider response to investigate, such as key or model access. Cohere strict tool schemas do not support numeric range or array length constraints, so those limits are enforced by the API's server-side validation instead. The log deliberately excludes prompts, provider response bodies, and credentials. `/api/v1/ai/health` also reports whether the key is configured and which models are selected, and requires an operations account.
