# DUKASURE Product Health Audit

**Audit date:** 2026-12-17  
**Scope:** Repository source, migrations, route wiring, deployment configuration, docs, and executable baseline checks.  
**Method:** Findings below are based on inspected code and commands actually run. No production database, Firebase project, Daraja credentials, or public callback was available, so no live transaction or responsive browser behavior is claimed as verified.

**Status note:** The findings below include the initial audit baseline. The remediation update near the end records what changed afterward and what remains unverified.

## Overall maturity

DUKASURE is a substantial prototype with a real React storefront, PostgreSQL-backed catalog/order APIs, Firebase token verification, and early payment/escrow/admin endpoints. It is **not launch-ready for real transactions or public seller/operations workflows**. Important screens overstate or locally simulate operational capabilities, and authorization/state validation gaps remain around payment and dispute data.

The strongest evidence is in server-side order creation, inventory checks, token verification, role middleware, catalog reads, and isolated order-domain tests. The weakest areas are end-to-end integrations, user authorization on sensitive read APIs, payment callback trust, refunds/payouts, vendor onboarding, and admin UI integration.

## Severity summary

| Severity | Finding |
|---|---|
| **P0 (mitigated, needs integration verification)** | Sensitive payment and dispute reads were not scoped to the user's buyer/vendor/operations principal. Current payment reads require buyer ownership or operations; dispute reads require buyer, vendor owner, or operations. |
| **P0 (mitigated, not provider-verified)** | The M-Pesa callback previously accepted unauthenticated status payloads. It now requires a configured high-entropy callback token and validates merchant ID, amount, phone, receipt, and order eligibility. |
| **P0 (unsafe mutations blocked)** | Dispute resolution previously marked orders/payments refunded or escrow released without provider movement. The endpoint now returns 503; provider refunds and payouts remain unavailable. |
| **P1 (routing fixed; operations still preview-only)** | Operations role loading and navigation are now supported, but admin screens still use local/sample data and their decision actions are disabled. |
| **P1** | Buyer, vendor, and operations workflows are not connected end-to-end: wishlist/cart are transient, vendor KYC UI is local-only, and buyer dispute/delivery screens are absent. |
| **P1 (mitigated)** | An order with an active M-Pesa prompt could be cancelled as unpaid. Cancellation now rejects orders with initiated/pending payments. |
| **P1 (mitigated)** | A second idempotency key could initiate a second prompt for one order. Initiation now reuses an active payment and persists an initiated record before the provider call. |
| **P1 (safe unavailable state)** | Delivery OTPs were returned to the vendor API caller. Both delivery endpoints now return 503 until buyer-only OTP delivery is configured. |
| **P1 (safe unavailable state)** | Auto-release had no scheduler and recorded a release without a provider payout. The manual endpoint now returns 503; no automatic release worker exists. |
| **P2** | Notifications have read APIs but no visible frontend inbox or event-producer coverage. |
| **P2** | Product variants, MOQ, real alternate images, and persistent wishlist are not represented in the product schema/API. |
| **P2** | Dialogs/drawers do not consistently implement focus trapping, focus restoration, Escape handling, and body scroll locking. |
| **P2 (fixed)** | Admin overview had stale `/operations/...` links and the dispute router was mounted twice; links and duplicate mount were corrected. |
| **P2 (fixed)** | Firebase credential parse errors included a prefix of the raw environment value; the error no longer exposes it. |
| **P3** | Vite reports an ineffective dynamic import for `src/lib/api.ts`; some static/sample helpers are unused by the live catalog path. |

## Feature-by-feature status

| Area | Status | Evidence and limitations |
|---|---|---|
| Authentication | **Implemented, partially verified** | Firebase email/password and Google flows, password reset, and Firebase Admin token revocation checks exist. No phone OTP flow. Frontend now waits for role resolution and fails closed on role API errors; operations is included in role types. |
| Buyer experience | **Partially implemented** | Home, explore/search/category/price/sort, product/vendor details, profile, cart, checkout, and order routes exist. Cart and saved items are browser-memory state; wishlist is per-card component state and is lost on navigation/remount. |
| Product catalogue | **Backend-backed, incomplete** | API returns approved listings from verified sellers; database stores category, name, description, price, stock, and one image URL. No variants, MOQ, image upload/storage, or alternate-image metadata. Demo migration uses repeated generic local images. |
| Vendor experience | **Partially implemented** | Vendor profile, KYC-note, listing create/update, orders, and earnings endpoints exist. The account UI now upserts the authenticated vendor profile and submits a KYC note through the API. Evidence uploads are not implemented; product UI creates listings but does not expose editing despite a backend PATCH route. |
| Payments | **Implemented, hardened, not integration-verified** | Daraja STK Push now persists initiated requests, deduplicates active requests, scopes reads, and validates authenticated callback data. No live credentials, route/database tests, callback inbox, or reconciliation process are available. |
| Escrow | **Backend bookkeeping only; money movement disabled** | Holds and ledger tables remain. Release/refund mutation endpoints now fail explicitly because provider-backed payouts/refunds do not exist. Ledger entries are not consistently balanced double-entry records. |
| Delivery | **Unavailable safely** | OTP generation and confirmation endpoints now fail explicitly until a buyer-only SMS/OTP delivery provider exists. There is no buyer confirmation UI or tested delivery journey. |
| Disputes | **Opening/read APIs with resolution disabled** | Reads are principal-scoped and opening a dispute freezes a held escrow and order state transactionally. Resolution returns 503 until refunds/payouts are provider-confirmed. Buyer/admin UI still does not call these APIs. |
| Admin operations | **Preview-only / not launch-ready** | Frontend operations role loading/access works. React admin pages still use local/sample data; verification, moderation, and dispute decision buttons are disabled. No actual user-directory endpoint is wired. |
| Notifications | **Backend-only** | User-scoped list/read/read-all APIs and schema exist. No frontend notification center or verified producers for key transaction events were found. |
| Accessibility | **Partially implemented** | Global focus-visible styling, many labels/roles, and reduced-motion CSS exist. No screen-reader/keyboard audit was run; dialog focus handling and contrast across translucent surfaces need verification. |
| Performance | **Build verified, runtime unverified** | Frontend build succeeds. Latest observed main JS output is 411.71 KB (122.29 KB gzip), CSS 31.80 KB (7.13 KB gzip). No runtime profiling, Core Web Vitals, or device testing was run. Vite reports an ineffective dynamic import warning. |
| Security | **Not launch-ready** | Firebase ID token verification and server role middleware are present. Payment/dispute read authorization, callback trust, refund/payout truthfulness, and credential error handling need remediation. |
| Reliability | **Partially implemented** | API has rate limiting, Helmet, input validation, database transactions, and health check. No transaction reconciliation/expiry worker, callback inbox, or end-to-end failure tests. |
| Responsive design / PWA | **Implemented, not visually verified** | Tailwind responsive layouts, mobile navigation, manifest, and service worker exist. No browser validation at required viewport widths was run in this audit. |
| Testing | **Narrow coverage** | Baseline frontend domain tests passed 7/7; backend AI tests passed 9/9. No route integration, database migration, payment callback, component, accessibility, or E2E tests are present in the observed test scripts. |
| Deployment | **Partially configured** | Render API/database Blueprint and migration command exist. The deploy config/docs omit the Daraja variables needed for payment; current local environment lacks DB/Firebase settings, so migrations and live checks cannot run. |

## Completed functionality observed

- Server-side product catalog retrieval filters by approved listing and verified vendor.
- Firebase bearer tokens are verified server-side, with role middleware on sensitive mutations.
- Order creation validates request shape, locks inventory rows, checks availability/stock, calculates totals server-side, persists order items, and decrements stock transactionally.
- Order creation supports request idempotency and rejects reuse of a key with a different request.
- Unpaid order cancellation and stock restoration are transactional.
- Isolated order-state tests cover failed/successful callbacks, escrow release, disputes, and delivery OTP logic.
- Existing UI includes buyer, vendor, and operations page components plus EN/SW localization.

## Critical backend/frontend integration gaps

1. Operations screens call local AppState methods that throw “unavailable” or display sample data, while real `/api/v1/admin/*` routes are not wired into the screens.
2. Buyer dispute creation/read and delivery confirmation are not wired to the existing backend routes.
3. Vendor profile and KYC-note submission now use `/vendors/profile` and `/vendors/kyc`; document evidence upload and product editing remain incomplete.
4. The frontend auth state declares only buyer/vendor while route protection requires operations; auth loading ends before role fetching finishes.
5. Backend payment/escrow state changes are not backed by a real refund or vendor payout integration.
6. Notification APIs are not represented in the route/UI shell and transaction event production is incomplete.
7. Local DB migration execution was not possible in the audited environment because `DATABASE_URL` and `FIREBASE_PROJECT_ID` were not configured.

## UX, accessibility, and performance weaknesses

- Product card saved state is ephemeral; cart is lost on reload.
- Product photos/stock/prices in the demo data do not have product-specific media or stock reservation expiry.
- Cart/checkout don't surface a delivery estimate, and do not provide a price/inventory refresh recovery flow.
- M-Pesa pending status can remain unresolved without a reconciliation path; closing the sheet removes active client polling.
- Product and route empty states exist, but several loading states are text-only rather than dimension-preserving skeletons.
- Dialogs/slide-over components do not consistently lock scrolling, trap/restore focus, or dismiss via Escape.
- Existing accessibility support is code-level only; no automated/manual assistive technology pass was run.
- No browser-based layout, interaction, or visual regression evidence exists.
- Main bundle size is moderate for this app but there is no route-level lazy loading and a bundler warning indicates mixed dynamic/static imports.

## Technical debt and maintainability

- Competing/local domain state and API-backed state coexist in `AppState`, while Operations pages still rely on placeholder state.
- User-facing documentation and UI notices disagree with implemented payment API paths.
- `app.ts` mounts the disputes router twice.
- Admin links use a route prefix that does not match the registered routes.
- Dispute migrations define overlapping schemas; the migration using `CREATE TABLE IF NOT EXISTS` does not reconcile an already-created table to its alternate columns.
- Backend tests focus on pure AI/domain modules, not database/API contracts.
- Some frontend API types use `any`; the app has no shared generated API contracts.

## Checks executed after remediation

- `npm run build`: **PASS**; Vite emitted an ineffective dynamic import warning. Bundle output: 411.71 KB main JS (122.29 KB gzip), 31.80 KB CSS (7.13 KB gzip).
- `npm test`: **PASS, 7/7**.
- `npm --prefix backend run build`: **PASS**.
- `npm --prefix backend test`: **PASS, 12/12**, including callback parser/token/metadata tests.
- Database migrations 006/007, live Firebase, Daraja callback, mobile/tablet/desktop browser, and accessibility testing: **NOT RUN** (required environment/browser setup unavailable).

## Remediation update

- Added `payments.phone_number` migration and persist the requested phone for callback verification.
- Payment initiation now stores an `initiated` row before contacting Daraja, reuses an active request for the order, rejects changed idempotency-key payloads, and exposes a principal-scoped current-payment lookup.
- Callback handling now uses `MPESA_CALLBACK_TOKEN` (minimum 32 characters), compares it in constant time, checks callback shape/merchant ID/amount/phone/receipt, and rejects payments for orders no longer eligible for confirmation.
- Callbacks that arrive before checkout-ID persistence are retained idempotently in `payment_callback_inbox` instead of being discarded. A retry can process them after the payment ID is persisted; there is still no automatic replay/reconciliation worker, and migration 007 must be applied before deployment.
- Payment status and dispute reads are principal-scoped. Cancelling an order with an active payment is rejected.
- Dispute opening now requires confirmed payment and an active held escrow, then freezes escrow and changes the order to disputed in the same transaction.
- Dispute resolution, escrow auto-release, and delivery confirmation are explicitly unavailable (`503`) until their money movement or buyer-only OTP delivery dependencies exist. This is intentionally safer than returning success-shaped local ledger state.
- Frontend auth now recognizes operations, waits for role retrieval, fails closed when role retrieval fails, and offers a retry. Operations users have an admin navigation entry.
- Vendor onboarding now checks `/vendors/me` before requesting dashboard data, returns a clear profile-setup path when none exists, and saves the real profile/KYC note through the backend instead of changing local sample state. Document uploads remain unavailable.
- Admin verification/listing/dispute decisions remain local preview operations and are now disabled. Stale admin links were corrected.
- These changes have compile and unit-test evidence only; database migrations, route integration, live callback, and browser behavior remain unverified.

## Prioritized remediation plan

1. **P0 — Sensitive-data authorization:** restrict payment status and dispute reads to their buyer/vendor/operations principals.
2. **P0 — Callback trust:** require a high-entropy callback token, validate stored merchant/checkout identifiers, and verify amount/phone metadata before confirming payment.
3. **P0 — Truthful money states:** do not mark refund/payout complete unless a provider confirms it; otherwise expose an explicit unavailable/pending reconciliation state.
4. **P1 — Payment/order race:** prevent cancellation while an STK request is active and prevent a second active request for the same order, independent of idempotency key.
5. **P1 — Role and operations:** fix operations role loading/access and wire admin UI to authorized API routes; remove stale route links/sample success behavior.
6. **P1 — Vendor onboarding and buyer recovery:** connect vendor profile/KYC and buyer dispute/delivery workflows to backend APIs; implement safe pending-payment recovery.
7. **P1 — Operational reliability:** add scheduled release/reconciliation and inventory reservation expiry only after financial semantics and audit records are defined.
8. **P2 — Persistence and commerce detail:** persistent wishlist/cart, variants/MOQ schema/API, real media uploads/alternate media, and delivery estimates.
9. **P2 — Accessibility/performance:** focus management, reduced-motion and contrast validation, mobile browser checks, route splitting, and interaction tests.

## Launch decision

**Do not enable real customer payments, refunds, vendor payouts, or public operational decision-making based on the current implementation.** First close P0 authorization/callback/money-state issues, then verify every role-scoped workflow against a staging database and provider sandbox with automated integration tests.
