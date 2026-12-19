# DUKASURE production readiness audit

Audit performed from the checked-out source on 2026-12-17. No production database, Firebase tenant, Render deploy, Safaricom sandbox, Cohere key, SMS or email provider was available. Repository inspection is not live verification.

## Findings

| Severity / status | Finding and affected files | Reproduction / evidence | Recommended fix |
|---|---|---|---|
| P0 · BLOCKED | Payment and escrow cannot complete the lifecycle. `backend/src/routes/orders.ts`, `backend/src/routes/disputes.ts`, `backend/src/routes/payments.ts` | Delivery OTP, buyer delivery confirmation, auto-release, and dispute resolution return 503. No refund or vendor payout API exists. | Implement audited provider-backed workflows, with double-entry accounting, transactional state transitions, reconciliation and integration tests before accepting real funds. |
| P0 · PARTIAL | Callback trust is a high-entropy bearer token in the callback URL. `backend/src/lib/daraja.ts`, `backend/src/routes/payments.ts` | Daraja callback URL receives `callbackToken` as a query parameter. No provider signature verification is present. | Confirm current Daraja callback authentication options with Safaricom; if none exist, treat the URL secret as a compensating control, rotate it, prevent URL logging, and reconcile independently. |
| P0 · PARTIAL | Unknown STK outcome can become unreconcilable automatically. `backend/src/routes/payments.ts`, migrations `007_payment_callback_inbox.sql` | STK timeout leaves a payment `initiated` without `CheckoutRequestID`; unmatched callback is retained in inbox, but no worker links/replays it or queries Daraja. | Add a protected reconciliation queue and provider query workflow; keep retry blocked until the original outcome is resolved. |
| P0 · PARTIAL | Ledger is not double-entry balanced. `003_transaction_infrastructure.sql`, `backend/src/routes/payments.ts` | Successful callback writes one credit to `escrow_hold`; no balancing buyer-funds debit or posting invariant exists. | Introduce balanced immutable journal batches and database-enforced idempotency before any payouts/refunds. |
| P1 · FIXED | The API could start serving against an outdated database schema if Render's pre-deploy migration was skipped. `backend/package.json`, `render.yaml` | The deployment returned `42703` for `order_items.product_grade_id`; connectivity health passed despite the missing migration 011 column. | Render keeps its pre-deploy migration; the production start script now applies pending migrations before starting the API. Transactional migration history and an advisory lock prevent duplicate application. |
| P1 · FIXED | External Daraja requests lacked network timeouts and response-shape checks. `backend/src/lib/daraja.ts` | `fetch()` calls had no `AbortSignal`; response JSON was trusted. | Added 10-second OAuth and 15-second STK timeouts and required response fields. An STK timeout remains an unknown financial state and must not trigger a blind retry. |
| P1 · FIXED | Successful callback created a held `escrow_holds` row but left `orders.escrow_status` at `none`, so buyer/AI order views could disagree. `backend/src/routes/payments.ts` | Trace success callback: it changed `payment_status` but did not update the order escrow field. | Successful callback now updates `payment_status` and `escrow_status='held'` in the same transaction as payment, escrow, ledger and audit writes. PostgreSQL integration verification remains outstanding. |
| P1 · FIXED | Generic API errors logged the entire error object. `backend/src/app.ts` | Error middleware passed raw errors to `console.error`. | Log only request ID, error name and code; return generic client error. |
| P1 · PARTIAL | Sensitive operations have process-local rate limits. `backend/src/app.ts`, `backend/src/modules/ai/ai.routes.ts` | Express limiter defaults to local memory; multi-instance Render deployments do not share counts. No distinct login limiter exists because authentication is Firebase-hosted. | Use shared rate-limit storage for scaled deployment; apply provider-side Firebase abuse controls and per-route policy. |
| P1 · PARTIAL | Orders and several operations queues are unbounded. `backend/src/routes/orders.ts`, `backend/src/routes/vendors.ts`, `backend/src/routes/admin.ts` | Collection queries have no pagination parameters; buyer order query has no limit. | Add stable cursor pagination and client continuation before expected launch volume. |
| P1 · PARTIAL | Product variants and MOQ are absent from the catalogue schema and API. `001_initial_schema.sql`, `backend/src/routes/products.ts`, `backend/src/routes/vendors.ts` | Products contain category/name/description/price/stock only. | Do not claim variant or MOQ support. Design normalized variants and quantity constraints with migration and checkout enforcement. |
| P1 · PARTIAL | Vendor role self-selection is allowed. `backend/src/routes/users.ts` | An authenticated user can POST `/api/v1/users/role` with `{"role":"vendor"}`. It does not grant operations access; listings require a verified vendor profile. | Decide whether self-service vendor onboarding is intended. If not, gate the role transition and audit it; always retain verification before listings. |
| P1 · PARTIAL | Notifications are database inbox records only. `backend/src/routes/notifications.ts`, `005_notifications.sql` | No SMS, email, push provider or delivery worker exists. | Do not say an external notification was sent. Add an idempotent outbox and provider delivery tracking when provider contracts exist. |
| P2 · PARTIAL | Operations/admin lists and evidence storage are limited. `backend/src/routes/admin.ts`, `backend/src/routes/disputes.ts` | Queue endpoints are unpaginated; dispute `evidence` stores caller-supplied URLs and no upload/storage service exists. | Add pagination, HTTPS/host validation or managed object storage, access control and retention. |
| P2 · PARTIAL | Monitoring and backup restoration are not configured in source. `render.yaml`, `backend/src/routes/health.ts` | Health only checks `SELECT 1`; no application metrics, alert config, backup schedule or restore evidence is present. | Configure Render/database backup policies, external uptime/alerts, structured log ingestion and a tested restore runbook. |
| P2 · PARTIAL | UI workflows include explicit unavailable states and lack e2e verification. `src/app/`, `src/components/` | Product and order screens exist; operational financial actions are disabled by backend. No browser test suite or CI workflow is present. | Label disabled features clearly, add accessibility/device tests and real-API journey tests. |

## Feature classification

| Journey / feature | Classification | Evidence |
|---|---|---|
| Registration, login, password recovery | Backend only / provider-dependent | Firebase client auth exists; no backend OTP routes. Firebase tenant setup and recovery controls were not verified. |
| Product browse/search/filter | Implemented but not verified | Public catalogue API and buyer pages exist; no production query/traffic verification. |
| Product details, variants, MOQ | Partially implemented | Detail/stock/price exist; variant and MOQ persistence/enforcement is missing. |
| Cart and checkout/order creation | Implemented but not verified | Cart is browser state; order API validates stock/price and creates unpaid order. No DB E2E test. |
| M-PESA payment | Partially implemented | STK and callback APIs exist; no authoritative timeout reconciliation or production sandbox evidence. |
| Order history/tracking | Partially implemented | Buyer orders API exists; delivery state mutations are unavailable; list has no pagination. |
| Delivery confirmation/72-hour release | Missing / unavailable | Routes return 503; schema fields alone do not implement secure OTP. |
| Dispute intake | Backend only / partially implemented | Authenticated buyer can freeze held escrow; no production DB or race test. |
| Dispute resolution/refunds | Missing / unavailable | Resolution returns 503; no refund provider integration. |
| Buyer support | Partially implemented | AI ticket table/API exists; no operator support queue or service-level process. |
| Vendor onboarding/KYC | Partially implemented | Vendor profile and note submission exist; no identity document storage or verification evidence flow. |
| Vendor product management | Backend only / partially implemented | CRUD endpoints exist and enforce owner/verified status; frontend and live API journey not verified. |
| Vendor orders/earnings | Backend only / partially implemented | Read APIs exist; earnings are escrow status aggregates, not withdrawable payout balances. |
| Admin vendor/listing moderation | Backend only / partially implemented | Protected endpoints exist; current operations UI uses local preview state and disabled buttons, not those APIs. |
| Admin transactions/audit | Backend only / partially implemented | Protected list endpoints exist; current UI uses local preview records. |
| Admin user/role management | Missing | No backend user directory/role management endpoint; no secure UI workflow. |
| Reviews | Missing | No review schema or endpoint found. |
| Notifications | Backend only | In-app database inbox/read APIs exist; no SMS, email or push delivery provider/worker. |
| Maps, image/file storage | Missing | No integration or controlled upload pipeline found. |
| AI marketplace support | Partially implemented | Cohere, catalogue/order tools and FTS exist; no live provider/database or security integration verification. |
| Responsive/accessibility QA | Implemented but not verified | Responsive styles and some accessible labels exist; no 375/390/412, tablet, keyboard or screen-reader test run. |

## Launch assessment

**NO-GO for real-money production.** Payment initiation and callback code exist, but end-to-end reconciliation, balanced ledger accounting, refunds, payouts, delivery confirmation and dispute resolution are not production-complete. A successful build or sandbox callback would not close these findings.
