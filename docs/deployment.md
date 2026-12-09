# Deployment runbook

Dukasure deploys to Render via the Blueprint in `render.yaml`: an API web service plus a private PostgreSQL database in Singapore.

## Prerequisites

- Render account connected to this repository.
- `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `WEB_ORIGIN` provided as Render secret environment variables (never commit the service-account JSON).
- `VITE_API_BASE_URL` set in the frontend hosting provider's build environment to the deployed API origin.

## What `render.yaml` does

| Field | Value | Purpose |
|-------|-------|---------|
| `buildCommand` | `npm ci --include=dev && npm run build` | Installs deps and builds the TypeScript backend |
| `preDeployCommand` | `npm run migrate` | Applies DB migrations before the new release goes live |
| `startCommand` | `npm start` | Runs `node dist/server.js` |
| `healthCheckPath` | `/api/v1/health` | Render health check on database connectivity |

## Env vars on `dukasure-api`

| Var | Source | Notes |
|-----|--------|-------|
| `DATABASE_URL` | fromDatabase `dukasure-postgres` connectionString | Injected by Render private DB |
| `FIREBASE_PROJECT_ID` | secret env | Required by `config.ts` |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | secret env | Service account for admin token verification |
| `WEB_ORIGIN` | secret env | CORS origin for the frontend |
| `DELIVERY_FEE_KES` | `"150"` | Delivery fee in KES |
| `PORT` | default `3000` | Render sets `PORT` automatically |

## Frontend env

`VITE_API_BASE_URL` — deployed API origin. Leave empty to use the Vite `/api` proxy during local development.

## Deploy checklist

1. Connect repo to Render and create a Blueprint from `render.yaml`.
2. Provide `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `WEB_ORIGIN` when prompted.
3. Confirm `preDeployCommand` (`npm run migrate`) runs successfully in the deploy log.
4. Verify `GET /api/v1/health` returns `{"status":"ok","database":"connected"}`.
5. Set `VITE_API_BASE_URL` on the frontend host and redeploy the frontend.

## Local development

```sh
# backend
cp backend/.env.example backend/.env
# set DATABASE_URL, FIREBASE_PROJECT_ID, FIREBASE_SERVICE_ACCOUNT_JSON in backend/.env
npm --prefix backend run db:migrate
npm run api:dev

# frontend
npm run dev   # proxies /api to http://127.0.0.1:3000
```

Backend listens on port `3000`. `GET /api/v1/health` checks PostgreSQL.

## Post-deploy verification

- `GET /api/v1/health` → `{"status":"ok","database":"connected"}`
- `GET /api/v1/products` → `200` with `{ products, deliveryKes }`
- Sign in via Firebase, then `GET /api/v1/orders` → `200` with the buyer's orders

## Production requirements (before enabling payments/seller workflows)

1. Integrate M-Pesa server-side, validate provider callbacks, reconcile duplicates.
2. Add expiring inventory reservations and a server-owned ledger before accepting payments.
3. Implement server authorization, audit records, seller onboarding, moderation, dispute handling, and evidence storage before exposing vendor/operations routes.
4. Add database changes as new numbered migrations in `backend/src/db/migrations/`; do not edit migrations already applied to a deployed database.
