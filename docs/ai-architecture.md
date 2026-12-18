# DUKASURE AI architecture

DUKASURE AI is a server-side Cohere v2 Chat integration. `COHERE_API_KEY` is read by backend configuration and is never sent to the Vite frontend.

## Request path

1. `AIAssistant.tsx` posts a bounded message and optional conversation ID to `/api/v1/ai/chat`.
2. Backend validates Firebase identity when supplied, rate-limits the chat endpoint, and verifies conversation ownership. Guest sessions use a browser-generated session ID and should not be used for private order information.
3. Route persists the user message and loads at most 12 prior user/assistant messages.
4. `ai.service.ts` calls Cohere V2 with the configured model, system guidance and read-only function tools.
5. `ai.tools.ts` validates tool arguments with Zod and queries PostgreSQL. Buyer transaction lookups are constrained by authenticated buyer ID.
6. Final assistant text, tool names and returned token usage are persisted; the route returns a JSON response. There is no native streaming implementation.

## Components

- `backend/src/modules/ai/ai.routes.ts`: chat, conversation, feedback, human support and health endpoints.
- `backend/src/modules/ai/ai.service.ts`: Cohere client, bounded tool-call loop and response assembly.
- `backend/src/modules/ai/ai.tools.ts`: strict tool definitions, Zod validation and live catalogue/order/payment reads.
- `backend/src/modules/ai/ai.retrieval.ts`: PostgreSQL English full-text policy/FAQ retrieval.
- `backend/src/modules/ai/ai.prompts.ts`: assistant behavior and safety instructions.
- `src/components/ai/AIAssistant.tsx`: responsive chat panel, catalogue/order cards and explicit human support action.

The assistant has no tool for refund, payout, escrow release, dispute decision, order creation/cancellation or support-ticket creation. Human support uses the separate authorized API workflow. All status values shown by the assistant are informational; controlled marketplace workflows perform financial or order actions.

## Cohere compatibility and limits

The current default model is `command-a-03-2025`; the ID and Chat v2/tool-use capabilities appear in Cohere's [Command A documentation](https://docs.cohere.com/docs/command-a). Cohere strict tool mode requires at least one required argument per tool; definitions and regression tests enforce that requirement ([tool schema requirements](https://docs.cohere.com/v2/docs/tool-use-parameter-types)). Runtime account access and model behavior still need a real staging request.

Product/order source data is PostgreSQL, not model knowledge. Policy retrieval is separate and currently seeded English FTS without approval/version/effective-date administration. Product MOQ/variant data are unavailable. Responses are JSON, bounded by `AI_MAX_TOKENS`; true streaming, shared rate limits, and cost budgets are not implemented.

For readiness, tool authorization and operational gaps, see [follow-up audit](ai-followup-audit.md), [tool security](ai-tool-security.md), [knowledge base](ai-knowledge-base.md), and [production readiness](ai-production-readiness.md).
