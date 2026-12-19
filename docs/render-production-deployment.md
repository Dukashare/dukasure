# Render production deployment runbook

The repository Blueprint is `render.yaml`. It provisions one API service and PostgreSQL; the frontend is hosted separately. Current configuration sets `preDeployCommand: npm run migrate`, `startCommand: npm start`, and `/api/v1/health`. The `start` script applies pending migrations before launching the API as a fallback if the pre-deploy step was skipped. The Vercel frontend uses the repository's `vercel.json` rewrite so React Router paths resolve to `index.html`.

## Required API environment

Set in Render's secret environment UI (never in Git): `DATABASE_URL` (Blueprint database reference), `FIREBASE_PROJECT_ID`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `WEB_ORIGIN`, `COHERE_API_KEY` if AI is enabled, and Daraja `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_CALLBACK_URL`, `MPESA_CALLBACK_TOKEN` if payment initiation is enabled. Non-secret settings: `PORT` (Render injects), `DELIVERY_FEE_KES`, `MPESA_ENV`, `COHERE_CHAT_MODEL`, `COHERE_EMBED_MODEL`, `AI_MAX_TOKENS`, `AI_TEMPERATURE`, `AI_RATE_LIMIT`.

Set frontend build variable `VITE_API_BASE_URL` to the API origin and Firebase web app configuration (`VITE_FIREBASE_*`). Those Firebase web identifiers are public client configuration; never provide Admin credentials to Vite.

## Deployment steps

1. Review service/database region, plan, connection limits, data residency needs, current prices and backup/PITR options in Render before provisioning.
2. Configure Firebase authorized domains and verify service account least privilege. Configure `WEB_ORIGIN` to exactly the production frontend origin.
3. Configure Cohere only if AI is enabled. Keep Daraja in sandbox until the P0 payment gaps in [payment integrity](payment-and-escrow-integrity.md) close.
4. Review the pending migration list and backup the database. Migration 010 will fail if duplicate non-null checkout IDs exist; reconcile them before deploying.
5. Deploy and confirm the pre-deploy migration completes. The start script also checks/applies pending migrations before opening the API port; if either migration step fails, the new server does not start. If it fails, stop rollout and follow [rollback](#rollback).
6. Verify health, Firebase sign-in, public catalogue, buyer-owned orders, AI outage behavior, and provider sandbox flows. Do not make a real payment as a smoke test.

## Rollback

Render can roll back the application release, but database migrations are not automatically reversed. Migrations are additive and should be backward-compatible; restore a database snapshot only under an approved recovery plan. Do not manually delete or rewrite production migration records. Document the exact release, migration state, backup snapshot and decision owner in the incident record.

## Current limitations

No CI pipeline, deployment rollback automation, production smoke test, backup restore evidence, shared limiter, or production telemetry is configured in this repository. Render plans and settings require account access and were not verified live.
