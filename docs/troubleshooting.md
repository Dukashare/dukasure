# Troubleshooting runbook

This doc covers errors observed in browser console logs and how to interpret/fix them.

## 1. Talisman / ObjectMultiplex / MaxListeners warnings (not this repo)

Logs like these come from the **Talisman browser extension** injected into the page, not from Dukasure code:

```
contentscript.js:14974 MaxListenersExceededWarning: ... 11 close listeners added
contentscript.js:15051 ObjectMultiplex - orphaned data for stream "app-init-liveness"
page.js:1 Uncaught (in promise) e: Talisman extension has not been configured yet.
```

Files involved: `contentscript.js`, `page.js`, `content.js` — none exist in this repo. These appear because the user has the Talisman extension installed in their browser.

**Action:** None required from the Dukasure codebase. If noisy, disable/remove the Talisman extension or configure it.

## 2. `GET /api/v1/products 500` and `GET /api/v1/orders 500`

Both routes query PostgreSQL via `pool.query`:

- `backend/src/routes/products.ts:21`
- `backend/src/routes/orders.ts:26`

A `500` on both, at the same time, indicates the database is unreachable or the expected tables are missing.

### Root cause (fixed)

Migrations ran only as `render.yaml`'s `preDeployCommand` (build time), and the server (`startCommand`) never ran them. If the database wasn't ready when `preDeploy` executed, the tables from `001_initial_schema.sql` and `002_vendor_profile.sql` were absent, so every `pool.query` returned a `500`.

### Fix

- `backend/src/db/migrate.ts` — extracted an idempotent `runMigrations()` that does not close the pool; the original CLI `migrate()` wrapper remains for `npm run db:migrate`.
- `backend/src/server.ts` — `await runMigrations()` now runs before `app.listen`, so every deploy/start self-heals the schema.

### Verify after redeploy

```sh
curl https://dukasure.onrender.com/api/v1/health
# expected: {"status":"ok","database":"connected"}
```

If `500` persists, confirm on Render that `DATABASE_URL`, `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `WEB_ORIGIN` are set for the `dukasure-api` service.

## 3. "Talisman extension has not been configured yet" from `page.js`

This is thrown by the Talisman extension's content script when it tries to talk to a background page that isn't ready. Unrelated to Dukasure authentication or Firebase.

## 4. Local development checks

```sh
# typecheck both apps
npx tsc --noEmit            # frontend (root)
cd backend && npx tsc --noEmit

# run domain tests
npm test

# run backend migrations locally
npm run db:migrate          # root script -> backend/migrate

# start backend and frontend in separate terminals
npm run api:dev
npm run dev
```

Local backend listens on port `3000`; `GET /api/v1/health` checks PostgreSQL connectivity.
