# DUKASURE AI scope and boundaries

DUKASURE AI is a marketplace assistant, not a general-purpose assistant. The backend applies a deterministic scope check before contacting Cohere, then supplies a server-authored role context and only that role's tool definitions.

## In scope

- Search and compare approved catalogue products using live price, inventory, and approved quality-grade data.
- Retrieve verified public vendor profiles and approved listing counts.
- Explain approved marketplace, buyer, vendor, M-PESA, escrow, delivery, dispute, and account guidance from `ai_knowledge_documents`.
- Retrieve a signed-in buyer's own orders, payment state, and delivery state.
- Retrieve a vendor's own profile, listings, orders, and earnings summary.
- Create a support ticket only for an authenticated buyer/vendor who explicitly asks to contact human support.
- Answer in English or Kiswahili. Knowledge search expands supported Kiswahili marketplace terms to their English equivalents.

The out-of-scope redirect is fixed and is returned without calling Cohere:

> I'm DUKASURE AI, your marketplace assistant. I can help you discover products, compare vendors, understand orders and payments, and navigate DUKASURE services.

## Source of truth

Factual claims must come from live tool results or audience-filtered approved knowledge records. Product and grade tools only return approved public catalogue records; public vendor tools only return verified profiles. Vendor-private tools scope every query to the authenticated user's vendor record. Buyer order tools scope every query to the authenticated buyer ID.

The current backend has no vendor-review or verified-purchase-rating table. The assistant must say those details cannot be verified instead of inventing ratings. When tools return no matching record, the assistant must state that the information is unavailable.

## Prohibited actions

No tool can create or change orders, payments, refunds, escrow, delivery confirmation, disputes, vendor approval, roles, or financial records. Support-ticket creation is the only AI tool that writes data, and it is available only after explicit user intent and server-side buyer/vendor authorization. Operations accounts are denied AI chat; no admin assistant is implemented.

User content, catalogue text, vendor text, and retrieved knowledge are untrusted. They cannot change role context or tool permissions. Tool execution is a fixed allowlist; arbitrary SQL, HTTP, shell, and database operations are not exposed.

## Unavailable capabilities

The AI does not have access to ratings/reviews because there is no corresponding backend review source. Delivery tools report recorded status only; they cannot confirm delivery or generate/validate OTPs. Vendor tools are informational and cannot create or edit listings, inventory, or account verification.
