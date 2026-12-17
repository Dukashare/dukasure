# DUKASURE AI Implementation

## Backend

The implementation uses Cohere Node SDK `cohere-ai` 8.3.1 with API v2 and `CohereClientV2`.

Supported defaults:

- Chat model: `command-a-03-2025`
- Embedding model setting: `embed-v5.0-fast` reserved for later semantic retrieval
- Maximum response tokens: 800
- Temperature: 0.2
- Per-minute AI limit: 20

All model identifiers and limits are environment configurable.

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
