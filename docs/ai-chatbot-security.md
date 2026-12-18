# DUKASURE AI Security

## Secrets

`COHERE_API_KEY` exists only in backend environment configuration. It is never returned by APIs or bundled into Vite.

## Authentication and ownership

- Public catalogue and policy tools do not expose private records.
- Private tools require a Firebase-authenticated buyer.
- Order and payment tools enforce `orders.buyer_id = req.user.id`.
- Authenticated conversation history is scoped to `ai_conversations.user_id`.
- Guest conversations are scoped to a server-validated guest session identifier.

## Tool safety

- The model may call only the read-only tool allowlist in `ai.tools.ts`; support ticket creation is a separate user-controlled workflow.
- Zod validates tool arguments.
- Tool calls are not allowed to contain arbitrary SQL or arbitrary HTTP endpoints.
- Tool failures are normalized and never logged with credentials.
- AI response text is treated as untrusted product/support content.
- Conversation deletion physically removes the conversation and cascaded messages/feedback; retention expiry is not implemented.

## Safety boundaries

The assistant refuses to collect M-PESA PINs, passwords, authentication tokens, and unnecessary identity numbers. It must not claim an unknown or pending payment is confirmed. It cannot initiate a transaction or modify escrow, delivery, refund, or dispute state.
