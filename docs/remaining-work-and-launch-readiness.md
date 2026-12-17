# Remaining Work and Launch Readiness

## Decision

**Do not enable real customer payments, refunds, vendor payouts, or operational decisions in production yet.** The current repository builds and its narrow unit tests pass, but database, provider, browser, and deployed behavior have not been verified.

## Priority backlog

### P0 — Money and security

- [ ] Apply migrations 006 and 007 in staging and verify the resulting schema before deploying callback validation.
- [ ] Add payment route/database integration tests for duplicate requests, provider rejection, delayed/duplicate callbacks, mismatched callback data, and order cancellation races.
- [x] Persist early/unmatched callbacks idempotently in the callback inbox; do not discard callbacks that arrive before checkout-ID persistence.
- [ ] Add a monitored replay/reconciliation worker and operations visibility for retained callbacks.
- [ ] Verify Daraja sandbox setup, TLS callback reachability, callback token handling, and unknown-outcome recovery.
- [ ] Implement provider-confirmed refunds and vendor payouts before changing 503 responses for dispute resolution or escrow release.
- [ ] Define and test atomic, balanced ledger invariants, idempotency, authorization, and audit records.
- [ ] Review role/ownership enforcement with operations, vendor, and buyer identities against a staging database.

### P1 — Core marketplace journeys

- [ ] Connect buyer dispute creation/listing to the backend and preserve evidence on failure.
- [ ] Implement buyer-only delivery OTP distribution before enabling delivery endpoints.
- [x] Connect vendor profile/KYC-note onboarding and load vendor dashboard data through permission-checked APIs.
- [ ] Add protected KYC evidence upload and connect vendor product editing.
- [ ] Replace admin preview records with server-backed verification/moderation/dispute/transaction queues and audit records.
- [ ] Persist cart and wishlist; refresh inventory/prices before payment.
- [ ] Add retry/reconciliation guidance for session expiration, network loss, inventory changes, and delayed payment status.
- [ ] Implement backend-scheduled, dispute-aware auto-release only after provider payouts and ledger controls exist.

### P2 — Usability and quality

- [ ] Add product variants, MOQ, real image upload, and optional alternate product media.
- [ ] Add a notification center and event producers for order/payment/dispute updates.
- [ ] Add accessible focus management, Escape dismissal, scroll lock, and focus restoration to overlays.
- [ ] Validate keyboard, screen reader, contrast, touch targets, and reduced motion.
- [ ] Validate 375px, 390px, 412px, tablet, and desktop layouts in a real browser.
- [ ] Profile mobile performance and reduce bundle/assets only where measurements justify it.
- [ ] Expand reusable interaction components after functional/accessibility checks are in place.

## Dependencies

1. Provider sandbox credentials and callback URL are required for live payment verification.
2. Database access is required to apply migrations 006/007 and test transaction locking/schema constraints.
3. Refund and payout provider contracts are required before resolving monetary disputes.
4. SMS/OTP delivery credentials and a buyer contact policy are required before confirming delivery.
5. Browser automation and a configured staging environment are required for responsive/accessibility/E2E validation.

## Verified checks in this repository

- `npm run build` — PASS; Vite reports an existing ineffective dynamic import warning.
- `npm test` — PASS, 7/7.
- `npm --prefix backend run build` — PASS.
- `npm --prefix backend test` — PASS, 12/12.
- `git diff --check` — PASS at last check.

Database migrations, Firebase live auth, Daraja sandbox/callback, provider money movement, browser E2E, accessibility, and deployed smoke tests remain **not run**.

## Launch gate

Do not treat this checklist as complete until P0 work is integrated, staging tests exercise the real database/provider adapters, migrations are applied and verified, payment recovery is demonstrated under failure, and manual keyboard/responsive checks pass. No automatic release, refund, payout, or delivery completion should report success before its trusted backend/provider confirmation.
