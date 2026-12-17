# DUKASURE AI Implementation

## Backend

The implementation uses Cohere Node SDK `cohere-ai` 8.3.1 with API v2 and `CohereClientV2`.

Supported defaults:

- Chat model: `command-a-03-2025`
- Embedding model setting: `embed-v5.0-fast` reserved for later semantic retrieval
- Maximum response tokens: 800
- Temperature: 0.2
- Per-minute AI limit: 20

All model identifiers and limits are environment configurable. Cohere's current model documentation lists `command-a-03-2025` for Chat V2 and `embed-v5.0-fast` for Embed; only the chat model is called by this implementation. The Cohere client is reused within the backend process and configured with a 30-second SDK timeout. Provider calls are not retried by application code. The chat endpoint currently returns JSON; it does not advertise streaming. Model identifiers were checked against the [Command A](https://docs.cohere.com/docs/command-a) and [Embed models](https://docs.cohere.com/docs/cohere-embed) documentation on 2026-12-17.

## Database

Migration `009_ai_assistant.sql` creates:

- `ai_conversations`
- `ai_messages`
- `ai_feedback`
- `ai_support_tickets`
- `ai_knowledge_documents`

Knowledge uses PostgreSQL `tsvector` and `plainto_tsquery`. Embeddings are not required for the initial implementation.

## Tools

Public tools search live approved listings and retrieve approved policy passages. Authenticated tools retrieve only the buyer's own orders, payment status, and delivery/escrow status. Support escalation creates a real `ai_support_tickets` record.

No tool can execute SQL proposed by the model, initiate payment, release escrow, refund money, or resolve disputes.
