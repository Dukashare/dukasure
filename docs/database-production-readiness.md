# Database production readiness

## Findings

| Status / priority | Evidence | Action / remaining work |
|---|---|---|
| PARTIAL · P0 | PostgreSQL schema uses foreign keys, checks and several idempotency/owner uniqueness constraints. Monetary amounts use integer KES, appropriate while only whole shillings are accepted. | Add transaction-level, ledger-balance and state-transition invariants before enabling payouts/refunds. |
| PARTIAL · P0 | `payments.checkout_request_id` has a non-unique index, while callback lookup expects one payment. | Added migration `010_payment_checkout_uniqueness.sql` to enforce unique non-null checkout IDs. Apply and verify on a production-like DB; it intentionally fails on duplicate historical IDs so they can be reconciled first. |
| PARTIAL · P1 | Migrations have repeated numeric prefixes (`003_*`, `004_*`, `005_*`); current runner sorts filenames lexically and serializes each transaction with a PostgreSQL advisory lock. | Use globally increasing unique migration versions for future changes; do not edit applied migrations. Test fresh install and upgrade from an existing snapshot. |
| FIXED · P1 | A release can start against a database missing a newly required column if its pre-deploy migration was skipped. | Render retains `preDeployCommand`; the production start script also applies pending migrations before serving requests. The runner serializes concurrent attempts with a PostgreSQL advisory lock. |
| PARTIAL · P1 | Connection pool max is 10 per process; multiple instances multiply total connections. | Set pool size against Render PostgreSQL connection limit and planned instance count; add pool saturation monitoring. |
| PARTIAL · P1 | Buyer, vendor and admin history queries are not consistently paginated. | Add cursor pagination before production catalogue/order volume grows. |
| PARTIAL · P1 | Foreign-key cascade behavior intentionally retains buyer/vendor/order dependencies, while AI conversations and order items cascade. Ledger/payment ownership uses restrictive references except some payment/escrow order cascades. | Review retention/deletion against immutable financial audit requirements; never cascade-delete financial evidence. Consider `RESTRICT` on financial rows and soft-delete identities. |
| BLOCKED · P1 | No backup schedule, restore test result, or production-like migration exercise is checked into the project. | Configure provider backups/PITR, document retention, restore to isolated DB and record evidence before launch. |
| PARTIAL · P2 | Product catalogue uses JSONB bilingual text, but no variant or MOQ structure. FTS knowledge index exists; no pgvector use. | Normalize variants/MOQ if required by commerce; current data volume does not justify vector search. |

## Migration procedure

Render runs `npm run migrate` in `preDeployCommand` before a new web release. The production start script repeats the migration check before serving, so a skipped pre-deploy migration cannot leave the API accepting requests against an outdated schema. The runner applies each migration in a transaction and obtains an advisory transaction lock. Review migration SQL for lock duration and rollback semantics; PostgreSQL DDL rollback depends on operation and statement. Migration 010 must be checked against duplicate checkout IDs before deployment.

No database was available for migration or query-plan verification during this audit.
