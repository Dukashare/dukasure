# Product quality grading progress

**Overall status: PARTIAL — implementation and local checks are complete; staging/database verification is outstanding.**

| Acceptance area | Status | Evidence / remaining work |
|---|---|---|
| Additive data model | COMPLETE (source) | Migration 011, optional `grading_enabled`, new grade table, nullable order references and audit events. Not applied to a database. |
| Flexible vendor grade definitions | COMPLETE (source/UI) | Vendor can add/edit/deactivate up to eight vendor-defined options with price, stock, localized details, MOQ, images, warranty/return and evidence reference. |
| Vendor ownership and validation | COMPLETE (source) | Owner-scoped route, strict Zod validation, uniqueness and claim checks. HTTP/DB integration tests pending. |
| Admin grade moderation and grading policy definitions | COMPLETE (source/UI) | Operations queue, reasoned approve/reject endpoint, localized policy CRUD; actions are audited. Requires staging role test. |
| Product cards | COMPLETE (source/UI) | Count, grade names, lowest/highest price; ungraded card branch preserved. |
| Product detail selection | COMPLETE (source/UI) | Approved in-stock grade comparison, selected details/images, dynamic price, stock and MOQ quantity. |
| Grade-aware cart | COMPLETE (source/UI) | Grade ID and quantity stored in localStorage, subtotal and MOQ controls use grade data; stale grades block checkout. |
| Server checkout validation | COMPLETE (source) | Product/grade row locks; ownership, approval, price, stock and MOQ checked from DB; grade inventory reservation and price/name snapshots. DB concurrency verification pending. |
| Cancellation inventory recovery | COMPLETE (source) | Cancellation restores base or grade stock from the corresponding order item reference. No DB integration test. |
| Existing non-graded products | COMPLETE (source compatibility) | Existing rows default grading off, existing order lines remain null-grade, checkout retains legacy price/stock calculation. Regression DB test pending. |
| Existing payment/escrow flow | COMPLETE (unchanged source path) | It consumes the resulting backend order amount; provider callback not modified. Verify graded order amount in staging. |
| Search and filtering | PARTIAL | Client filters grade names, grade-specific price and stock over existing catalogue response; no server-side grade search/pagination or browser tests. |
| Automated unit/build tests | COMPLETE (local) | Backend 6 files pass; frontend build and 1 existing test pass. |
| Staging integration suite | NOT STARTED | Dedicated PostgreSQL and browser resources not used. |

## Files and migration

- Migration: `backend/src/db/migrations/011_product_quality_grading.sql`.
- Backend: `backend/src/lib/productGrading.ts`, `backend/src/lib/productGrading.test.ts`, `backend/src/routes/products.ts`, `backend/src/routes/vendors.ts`, `backend/src/routes/orders.ts`, `backend/src/routes/moderation.ts`, `backend/src/routes/admin.ts`.
- Frontend: `src/data/catalog.ts`, `src/store/AppState.tsx`, `src/components/commerce/ProductCard.tsx`, `src/components/cart/SlideOverCart.tsx`, `src/app/BuyerPages.tsx`, `src/app/VendorPages.tsx`, `src/app/OperationsPages.tsx`, `src/app/App.tsx`.
- Documentation: the five product-grading docs in this directory.

## Deployment requirements

1. Apply migration 011 to a disposable staging database and verify it preserves existing products/orders.
2. Test vendor CRUD and owner boundaries, operations moderation/audit, buyer grade selection, final-unit concurrency, cancellation restore, and legacy checkout regression against PostgreSQL.
3. Verify M-Pesa order amount equals selected grade totals plus delivery; no provider transaction is needed to prove the database calculation, but sandbox callback testing should confirm reference amount matching.
4. Review evidence and authenticity claims operationally; a URL alone is not verification.
5. Complete browser/mobile accessibility checks before enabling grade management in production.

No production database was accessed or migrated.
