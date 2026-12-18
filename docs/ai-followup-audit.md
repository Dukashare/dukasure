# DUKASURE AI follow-up audit

**Date:** 2026-12-18  
**Scope:** repository implementation and current Cohere documentation; no staging DB, Firebase deployment, or Cohere account call was available. **AI production decision: NO-GO.**

## Component inventory

| Component | Status | Evidence and limits |
|---|---|---|
| Cohere SDK/API | PARTIAL | Server uses `CohereClientV2` and Chat v2 with server-only `COHERE_API_KEY`, 30-second SDK timeout and one SDK retry. No live provider check; provider failures are flattened to 503. |
| Model | COMPLETE (configured ID) / PARTIAL (deployed verification) | Default `command-a-03-2025` is a documented live Chat v2 model with tool use. Runtime override may change it; no deployment inspection. See [Cohere Command A](https://docs.cohere.com/docs/command-a). |
| Tool calling | PARTIAL | Fixed allowlist, server Zod validation and up to three tool cycles exist. Strict mode had two schemas with no required arguments; fixed and regression tested. Repeated support-ticket action has been removed from model tools. No live tool-call round trip tested. |
| Product catalogue | PARTIAL | Product search/details/comparison query approved listings from PostgreSQL. Search now supports category, min/max KES and in-stock filters, with text relevance ordering. MOQ/variants are absent from schema; Kiswahili search is not supported by English-only FTS. No live DB test. |
| Order/payment lookup | PARTIAL | Authenticated buyer tools constrain order queries by `buyer_id`; payment tool reports latest persisted attempt and order statuses. No staging parity, stale/unknown reconciliation, or ownership integration test. |
| Transaction mutations | COMPLETE (denied in AI tools) | Model tool allowlist exposes no refund, payout, escrow release, dispute decision, order creation/cancellation, or ticket creation. Support ticket creation remains a separate explicit marketplace route/UI action. |
| Authentication | PARTIAL | Optional Firebase auth is applied to chat; private tools require buyer role and owner predicates. Guest sessions use caller-supplied session IDs and are not cryptographic credentials. No Firebase/DB security integration test. |
| Conversation persistence | PARTIAL | Ownership-scoped retrieval and history limits exist. Conversation delete now hard-deletes the row and cascaded messages. No expiry/retention worker, list/history UI, or multi-account browser test. |
| Knowledge retrieval | PARTIAL | PostgreSQL English FTS over seeded policy/FAQ documents and audience scoping. No approval/version/effective-date workflow; no evidence all policies are current. Kiswahili search absent. |
| Streaming | MISSING | API returns a completed JSON response; no SSE, true Cohere stream, cancellation, or partial recovery. Previous fake streaming was removed. |
| Frontend | PARTIAL | Responsive full-screen mobile chat, product/order cards, suggested prompts, support escalation, live-region and error states exist. Added retry action. No feedback UI, history selector, focus trap, or browser/accessibility audit. |
| Logging/monitoring | PARTIAL | Tool names and billed token totals are persisted with assistant messages. Provider errors log only a generic event. No latency/cost aggregation, dashboards, alerting, or shared distributed rate limit. |
| Safety/language | PARTIAL | System prompt requires grounding and identifies prohibited financial actions; sensitive phrase checks are heuristic. Cohere docs describe multilingual ability but enumerate 23 languages without Kiswahili, so Kiswahili quality is not verified by provider documentation. |

## Current Cohere compatibility findings

The v2 Chat request, assistant/tool messages, `strict_tools`, `max_tokens`, and SDK client approach align with Cohere's documented API. Cohere explicitly requires at least one required argument for every schema when strict tool mode is enabled; `search_products` and `get_my_orders` previously violated this and now have required arguments plus Zod validation. [Chat API reference](https://docs.cohere.com/v2/reference/chat), [strict tool parameter requirements](https://docs.cohere.com/v2/docs/tool-use-parameter-types).

The configured default model is `command-a-03-2025`; Cohere lists Chat v2, tool use and multilingual capabilities for it. Documentation alone does not verify our account access, rate limits, exact installed SDK compatibility in deployment, model latency, costs, or Kiswahili quality. [Model details](https://docs.cohere.com/docs/command-a).

## Changes in this follow-up

- Corrected strict tool schemas and added tests for required arguments, read-only tool allowlist, and malformed private-tool arguments.
- Added product search filters for minimum/maximum price and availability, plus text relevance ordering.
- Removed AI tool execution for support-ticket creation; the user-controlled human support route remains separate.
- Conversation deletion now physically deletes the conversation so cascading FKs remove messages and feedback; linked support tickets retain their independent record with the conversation reference nulled.
- Added a retry-last-message action in the existing assistant UI.
- Added the documentation set listed in `ai-followup-progress.md`.

## Not verified

No live Cohere request, PostgreSQL integration, Firebase ownership test, browser/device test, cost dashboard, or staging transaction lookup was executed. Existing automated tests are not evidence of deployed integration or production readiness.
