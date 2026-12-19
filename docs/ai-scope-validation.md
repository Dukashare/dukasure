# DUKASURE AI scope validation

## Implemented

- Pre-provider scope guard returns the required redirect for clearly unrelated requests.
- Scope guard accepts common English and Kiswahili marketplace intents, product discovery, greetings, and short contextual follow-ups.
- System instructions state the authoritative server-derived role and require verified live data or approved knowledge for factual claims.
- Cohere tools are filtered by guest, buyer, or vendor role. Operations users are denied chat.
- Tool execution repeats authorization checks; all buyer/vendor reads are owner-scoped.
- Support-ticket tool exposure and execution require explicit support intent and an authenticated buyer/vendor. Linked orders and conversations are owner-checked.
- No transactional, financial, administrative, arbitrary SQL, HTTP, or shell tools are exposed.
- Public product responses include approved quality grades. Vendor profile/earnings tools expose only the authenticated vendor's own data.
- AI chat UI describes its marketplace purpose, presents role-appropriate suggested prompts, displays returned vendor profiles and grades, and is hidden for operations users.
- Kiswahili query aliases are expanded for approved knowledge search.

## Validation performed

Backend automated tests cover scope decisions, prompt requirements, role-specific tool sets, denied operations, sensitive requests, support intent, malformed arguments, approved product search/comparison, missing product handling, owner-scoped reads, provider-unavailable responses, and Kiswahili query expansion. Frontend tests and type-check/build cover the updated assistant UI.

## Known limitations

- Cohere behavior cannot be deterministically proven without a provider integration test. The prompt supplements, but does not replace, the backend scope gate and tool permissions.
- Scope classification is intentionally conservative and keyword-based; novel or ambiguous requests can be redirected. Explicit out-of-scope topic patterns take precedence over marketplace keywords.
- Vendor reviews and ratings are not available in the backend source of truth, so the assistant must disclose that limitation.
- Live role-isolation, migration, and end-to-end UI checks still need to run against staging with representative buyer/vendor accounts.
