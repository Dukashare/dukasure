# Milestone 1 — Trusted Transaction Infrastructure

Status: **Complete**

## Checklist

- [x] Backend transaction data model established (`payments`, `ledger_entries`, `escrow_holds`, `disputes`, `audit_events`).
- [x] Payment lifecycle implemented (initiated → pending → confirmed/failed → refunded).
- [x] Daraja STK Push integration (sandbox/production) with token caching.
- [x] Payment callbacks verified and idempotent (duplicate callbacks are no-ops).
- [x] Funds held in transaction ledger (escrow_hold credit on confirmation).
- [x] Delivery confirmation recorded (OTP-verified, 72-hour auto-release timer).
- [x] Automatic release and dispute freeze rules work (`process-auto-releases` endpoint skips disputed orders).
- [x] Refund and release operations are audited (audit_events rows on every state change).
- [ ] Integration tests cover successful and failed payment scenarios (requires live DB; domain tests cover order-state rules).

## Endpoints added

| Method | Path | Role | Purpose |
|--------|------|------|---------|
| POST | `/api/v1/payments/stk-push` | buyer | Initiate M-Pesa STK Push |
| POST | `/api/v1/payments/callback` | — | Daraja payment callback |
| GET | `/api/v1/payments/:id` | any | Payment status |
| POST | `/api/v1/orders/:id/delivery-otp` | vendor/ops | Generate delivery OTP |
| POST | `/api/v1/orders/:id/confirm-delivery` | buyer | Confirm delivery with OTP |
| POST | `/api/v1/orders/process-auto-releases` | ops | Release expired escrows |
| POST | `/api/v1/disputes/orders/:orderId` | buyer | Open a dispute |
| GET | `/api/v1/disputes/orders/:orderId` | any | List disputes |
| PATCH | `/api/v1/disputes/:id` | ops | Resolve dispute (release/refund) |

## Environment variables (Render)

- `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`
- `MPESA_CALLBACK_URL` (e.g. `https://dukasure.onrender.com/api/v1/payments/callback`)
- `MPESA_ENV` (`sandbox` or `production`)
