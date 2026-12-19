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

### Root cause and code fix

The PostgreSQL log `column oi.product_grade_id does not exist` confirms that the deployed database did not have migration 011's order-grade columns. The API's connectivity-only health check still passed, allowing requests to fail with `500`.

The production `start` script now runs the compiled migration CLI before starting the API. Render's `preDeployCommand` remains in place; startup is a fallback and fails closed if a pending migration cannot be applied. Migrations use a transaction and advisory lock, and the migration history prevents already-applied migrations from running again.

### Verify after redeploy

```sh
curl https://dukasure.onrender.com/api/v1/health
# expected: {"status":"ok","database":"connected"}

# In PostgreSQL, also verify the migration and column:
SELECT name FROM schema_migrations WHERE name = '011_product_quality_grading.sql';
SELECT column_name FROM information_schema.columns
WHERE table_name = 'order_items' AND column_name = 'product_grade_id';
```

Health only confirms database connectivity. Also retry the catalogue and an authenticated orders request. If `500` persists, inspect the logged PostgreSQL error code and confirm `DATABASE_URL` points to the intended database.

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
