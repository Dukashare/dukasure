# DUKASURE AI knowledge base

**Current state: PARTIAL.** Knowledge is seeded in migration `009_ai_assistant.sql` and retrieved through PostgreSQL English full-text search in `ai.retrieval.ts`. It is not a managed policy publication system.

## Current source material

Seeded topics include marketplace overview, buyer guide, M-PESA instructions/troubleshooting, escrow, delivery confirmation, refund guidance, disputes, vendor/listing guidance, account security and human support. `audience` values are public, buyer, vendor and operations. Retrieval returns up to four passages and source slug/title/source references. Vendor/operations requests can currently retrieve those audiences plus public; buyer and guest calls retrieve public plus buyer.

## Policy vs live records

- **Policy and general guidance:** retrieved from `ai_knowledge_documents`. It is static seeded copy, not live transactional state.
- **Product/catalogue facts:** queried from current approved products and verified vendors in PostgreSQL.
- **Buyer order/payment facts:** queried from persisted orders/payments, owner-scoped by buyer ID.
- Policy text must not be used to infer an individual's payment, refund, delivery or dispute state.

## Accuracy gaps

- No approval workflow, policy owner, effective date, expiry, version history, or publication audit exists.
- English FTS only; the assistant's Kiswahili response ability does not imply Kiswahili retrieval coverage.
- No terms/privacy policy passages were found in the seeded knowledge entries.
- Catalogue schema has no MOQ, variants, or bulk price tiers. Do not claim these facts.
- Existing product search filters category, KES range and stock; it does not prove delivery date or seller fulfillment capacity.

## Publication procedure required before production

Assign a named policy owner; add approved source URL/document and effective date; review payment/refund/dispute wording with operations/legal; version changes and retain publication audit; publish only after approval; test representative English and Kiswahili queries; remove or expire superseded rows; monitor unanswered/low-relevance questions. Never resolve an absent policy by prompting the model to invent one.

## Search design

PostgreSQL FTS is proportionate for the small corpus. No vector store is present or justified by current evidence. Add Kiswahili-aware search only with reviewed content and verified stemming/tokenization; consider a separate language vector/config only if a tested search quality baseline demonstrates a need.
