# Product quality grading

## Overview

Quality grading is optional and additive. Existing products default to `grading_enabled = false` and continue using their existing product-level price, stock, cart and order flow. Vendors may configure up to eight named grade options per product. Grade names/codes are vendor-defined; the application does not force fixed labels such as A/B or refurbished.

Only approved grades with positive stock are sent to public product responses. Each grade has a KES price, available stock, MOQ, bilingual description/condition/warranty/return text, included items and optional HTTPS images. Authenticity/originality/certification copy requires an evidence reference and operations approval. Counterfeit/replica claims are rejected. An evidence URL is a review aid, not proof by itself.

## Buyer experience

- Graded product cards show the available grade count, grade labels and lowest/highest available grade price.
- Explore filtering supports grade names and filters graded prices against the current price limit; price sorting uses eligible grade prices.
- Product details show approved available grades and update price, quantity, stock and MOQ from the selected option. The selected grade's condition, included items, warranty, return conditions and images are shown when provided.
- Grade ID and quantity are carried through browser cart storage and order submission. A stale/unavailable grade blocks checkout and must be removed.
- Product lines without grades retain their existing card, detail, cart and checkout behavior.

## Vendor and operations controls

Vendors manage grading from their product dashboard. A grade create/edit returns it to `pending`; it is not visible for sale until operations approves it. Omitted options are archived, not deleted, so prior order references remain valid. Operations can review submitted information/evidence reference and approve/reject with a note. Grade changes and decisions write `product_grade_audit_events`, which is also included in operations audit API results.

Enabling grading sets legacy product stock to zero to prevent sale of the same inventory through both the base product and grade stock. Vendors must allocate available units across grade stock fields. The prior base stock value is preserved in the grade audit event. Disabling grading archives all grades; vendors need to re-enter base stock before selling through the legacy product path.

## Checkout integrity

Checkout locks the product row and selected grade rows in one PostgreSQL transaction. The backend checks parent-product ownership/state, grade-to-product match, moderation approval, MOQ, stock and server-side price. It persists grade ID, grade name and unit-price snapshots in `order_items`, reserves grade inventory atomically and uses the resulting order total in the existing payment/escrow flow. Cancellation restores grade stock. Orders without a grade ID still use the legacy product price/stock path.

No payment, M-Pesa, escrow or settlement implementation was changed by grading.

## Current limits

- KES and quantities follow the existing whole-shilling/integer catalogue model.
- An order still contains one vendor, consistent with current checkout.
- Search/filtering is client-side over the existing product-list API result; no dedicated server grade-filter endpoint or pagination was added.
- The parent product's existing image remains the primary product image; grade-specific images appear in the selected-grade details.
- Grade option edits need fresh operations approval, including inventory/price edits.
- The migration was built but not applied to any database in this workspace. Stage and verify it before deployment.
