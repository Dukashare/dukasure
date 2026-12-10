# Milestone 3 — Hardening & Launch Readiness

Status: **In progress**

## Completed

- Notifications table + endpoints (`/api/v1/notifications`): list, mark read, mark all read.
- `app.set('trust proxy', 1)` — fixes rate-limit X-Forwarded-For behind Render.
- Role-based backend authorization via `requireRole()` on all vendor/admin/payment/dispute endpoints.
- Audit events on all state-changing operations.
- Idempotent payment callbacks and order creation.
- Escrow freeze on dispute; auto-release skips disputed orders.
- Zod validation on all request bodies.
- `FIREBASE_SERVICE_ACCOUNT_JSON` required on Render (fail-fast).
- Migration files copied to `dist/` during build.
- Gitignore for Firebase service-account JSON.

## Remaining

- [ ] Wire frontend VendorPages/OperationsPages to real backend endpoints (replace demo data).
- [ ] Accessibility audit (keyboard navigation, ARIA, contrast).
- [ ] Security review (CORS, rate limits, input sanitization, SQL injection via parameterized queries — already parameterized).
- [ ] Integration tests (payment scenarios — requires live DB).
- [ ] Production monitoring (error tracking, uptime).
- [ ] SMS/push notification delivery (currently DB-only).
EOF
cd /home/crimzor/Projects/ds && sed -i 's|- \[Milestone 2 — Vendor Dashboard & Admin Operations\](./milestone2.md)|- [Milestone 2 — Vendor Dashboard \& Admin Operations](./milestone2.md)\n- [Milestone 3 — Hardening \& Launch Readiness](./milestone3.md)|' docs/index.md && echo done