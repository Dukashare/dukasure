# DUKASURE AI Architecture

DUKASURE AI is a server-side Cohere integration for marketplace discovery and buyer support.

## Components

- `backend/src/modules/ai/ai.service.ts`: Cohere client initialization, chat, tool-call cycles, and structured responses.
- `backend/src/modules/ai/ai.tools.ts`: an explicit allowlist of live catalogue and buyer-owner tools.
- `backend/src/modules/ai/ai.retrieval.ts`: PostgreSQL full-text retrieval over approved knowledge documents.
- `backend/src/modules/ai/ai.routes.ts`: conversation, feedback, support, health, and chat API routes.
- `src/components/ai/AIAssistant.tsx`: launcher and responsive chat panel.

The frontend never receives or uses the Cohere API key. Cohere is invoked only by the backend. The model tool set is read-only for marketplace and financial records; support escalation is a separate explicit user action.

## Runtime flow

1. The frontend sends a message with an optional Firebase token and guest session identifier.
2. The backend validates the request and resolves conversation ownership.
3. Cohere receives the system prompt, bounded conversation history, and allowlisted tools.
4. If Cohere proposes a tool call, the backend validates arguments and executes an allowlisted read against PostgreSQL. Buyer reads are scoped to the authenticated buyer ID.
5. The final answer is stored in `ai_messages` and returned as JSON. The API does not currently stream model output.

The integration uses Cohere's v2 Chat API. Tool definitions and multi-step tool results follow Cohere's v2 message/tool-call format. See [Cohere Chat API](https://docs.cohere.com/v2/reference/chat), [tool use guide](https://docs.cohere.com/v2/docs/tool-use-overview), and [streaming reference](https://docs.cohere.com/v2/reference/chat-stream). Native streaming is deferred until the backend can persist partial responses and safely handle streamed tool-call transitions.

Private order tools require an authenticated buyer. Product and knowledge tools are public.
