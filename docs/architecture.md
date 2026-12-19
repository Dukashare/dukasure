# Architecture overview

Dukasure is a mobile-first marketplace for Nairobi buyers and sellers. It consists of a React/Vite frontend and a Node.js/Express backend backed by PostgreSQL.

## Repo layout

| Path | Purpose |
|------|---------|
| `src/app/` | Buyer, vendor, and operations route shells and page flows |
| `src/components/` | Shared UI and commerce/trust components |
| `src/domain/orderState.ts` | Order and escrow transition rules, independent of the UI |
| `src/lib/api.ts` | HTTP client that attaches Firebase ID tokens to protected calls |
| `src/store/AppState.tsx` | Catalog and order data loaded from the API |
| `src/lib/firebase.ts` | Firebase client initialization |
| `backend/src/app.ts` | Express app: CORS, helmet, rate limiting, routes, error handler |
| `backend/src/routes/` | `/health`, `/products`, `/orders`, `/users` |
| `backend/src/auth/` | Firebase ID-token verification and `requireUser` middleware |
| `backend/src/db/` | PostgreSQL pool, migration runner, migration SQL |
| `backend/src/server.ts` | API server entrypoint |
| `backend/src/db/migrate-cli.ts` | Applies pending migrations before the production server starts |
| `render.yaml` | Render Blueprint: API web service + private PostgreSQL database |

## Data flow

1. Browser signs in via Firebase (Google popup or email/password).
2. Frontend calls `GET /api/v1/products` / `GET /api/v1/orders` / `POST /api/v1/orders` with a Firebase bearer token.
3. Backend `requireUser` verifies the token, upserts the user row, then runs the request against PostgreSQL inside a transaction with advisory locks for idempotency.
4. Orders reserve stock until cancelled; payment/escrow/fulfilment are not yet enabled.

## Current transaction boundary

- PostgreSQL is authoritative for listings, stock, and orders.
- Payment, escrow, fulfilment, disputes, reviews, vendor onboarding, and operations actions are not enabled in the buyer app.
- Unpaid orders reserve stock until the buyer cancels them. Do not enable live sales until a payment provider and an expiry/reconciliation policy are configured.
