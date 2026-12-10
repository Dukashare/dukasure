# Milestone 2 — Vendor Dashboard & Admin Operations

Status: **Backend complete**

## Vendor endpoints (`/api/v1/vendors`)

- `POST /profile` — create/update vendor profile
- `GET /me` — own profile
- `POST /kyc` — submit KYC note
- `GET /products` — list vendor products
- `POST /products` — create product (verified vendors only)
- `PATCH /products/:id` — update product
- `GET /orders` — vendor's orders
- `GET /earnings` — held/released/refunded totals

## Admin endpoints (`/api/v1/admin`)

- `GET /vendors` — verification queue
- `PATCH /vendors/:id/verify` — approve/reject vendor
- `GET /listings` — listing moderation queue
- `PATCH /listings/:id/moderate` — approve/reject/archive listing
- `GET /transactions` — payments + escrows
- `GET /audit` — audit log (last 200)

## Hardening applied

- `app.set('trust proxy', 1)` — fixes express-rate-limit X-Forwarded-For warning behind Render's proxy.
- All endpoints enforce roles via `requireRole()` backend middleware (independent of Firebase identity).
- All audit-worthy actions write to `audit_events`.

## Frontend

- `VendorPages.tsx` and `OperationsPages.tsx` shells exist with demo data.
- Routes wired in `App.tsx` with `RoleRequired` guards.
- TODO: wire shells to real backend endpoints (replace demo data).

## Next: Milestone 3 — Hardening & Launch Readiness

- Notifications (order status, payment, dispute)
- Accessibility audit
- Security review
- Integration tests (payment scenarios, requires live DB)
- Production monitoring
EOF
cd /home/crimzor/Projects/ds && sed -i 's|- \[Milestone 1 — Trusted Transaction Infrastructure\](./milestone1.md)|- [Milestone 1 — Trusted Transaction Infrastructure](./milestone1.md)\n- [Milestone 2 — Vendor Dashboard \& Admin Operations](./milestone2.md)|' docs/index.md && echo done