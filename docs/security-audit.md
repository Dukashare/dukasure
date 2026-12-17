# Security audit

Audit scope: source-level review of API middleware, Firebase authentication, routes, SQL access, AI tools, deployment files and Git-tracked paths. No penetration test or production tenant was available. Results are not a legal or compliance certification.

## Findings

| Severity / status | Evidence and reproduction | Files | Required action |
|---|---|---|---|
| HIGH · PARTIAL | Callback authenticity uses a shared bearer secret in a query URL; anyone with a leaked URL can submit callback-shaped data. No signed provider payload check is implemented. | `backend/src/lib/daraja.ts`, `backend/src/routes/payments.ts` | Verify Safaricom-supported callback security; rotate secret, redact query URLs at every proxy/logging layer, add independent transaction reconciliation and alerting. |
| HIGH · PARTIAL | AI/provider/API rate limits are per-process memory. Run two API instances and requests are not globally counted. | `backend/src/app.ts`, `backend/src/modules/ai/ai.routes.ts` | Use a shared store or edge-level limits and test distributed enforcement. |
| HIGH · PARTIAL | No OTP, account recovery or login endpoints are implemented in this backend; Firebase owns credentials and recovery. | `backend/src/auth/`, Firebase console configuration | Verify Firebase MFA/password policy, abuse controls, authorized domains, account recovery and revocation in the deployed Firebase project. `verifyIdToken(token, true)` checks revocation. |
| HIGH · PARTIAL | Vendor self-service role transition exists; operations role cannot be self-assigned through this route. | `backend/src/routes/users.ts` | Confirm product intent; require review if vendor account role should only follow approved onboarding. Audit role changes. |
| MEDIUM · FIXED | Generic error middleware logged raw error objects, risking accidental SQL/provider detail exposure. | `backend/src/app.ts` | Sanitized to request correlation ID, error class and code. Avoid raw error logs in new routes. |
| MEDIUM · PARTIAL | `trust proxy` is fixed at one trusted hop. Correctness depends on Render's actual proxy chain and must be confirmed after deployment. | `backend/src/app.ts` | Verify forwarded-header behavior against Render; spoofed IP tests must not change rate-limit identity. |
| MEDIUM · PARTIAL | Dispute evidence accepts URLs and stores them as JSON; there is no controlled upload service or URL host policy. | `backend/src/routes/disputes.ts`, migration `003_transaction_infrastructure.sql` | Restrict to managed object storage references or validated HTTPS hosts; protect operator UI from hostile links. |
| MEDIUM · PARTIAL | Public API collection queries are not consistently paginated, enabling high-cost response/database requests. | `backend/src/routes/orders.ts`, `vendors.ts`, `admin.ts` | Add bounded pagination and query limits. |
| LOW · VERIFIED IN SOURCE | SQL is parameterized in reviewed route/tool queries; frontend renders AI messages as React text, not raw HTML. | `backend/src/routes/`, `backend/src/modules/ai/`, `src/components/ai/AIAssistant.tsx` | Preserve parameterized queries and text rendering. Add automated hostile-input coverage. |
| LOW · VERIFIED IN SOURCE | CORS uses configured exact `WEB_ORIGIN`; Helmet is enabled; JSON request size is capped at 32 KB; `x-powered-by` is disabled. | `backend/src/app.ts` | Verify production origin and CSP behavior with deployed frontend assets. |
| LOW · VERIFIED IN REPOSITORY CHECK | `.env` and Firebase Admin credential filename patterns are ignored; tracked-path and Git-history filename/pattern checks found no service-account file or obvious key pattern. This is not a comprehensive secret-scanner guarantee. | `.gitignore`, Git history | Run a dedicated secret scanner in CI and rotate any credentials found in provider consoles. |

## Authentication and authorization

Firebase Admin verifies ID tokens with revocation checking. Database role is stored server-side. Operations endpoints use `requireRole('operations')`; private order/payment lookups constrain buyer ownership. Vendor product writes constrain to the authenticated user's vendor row. These properties have not been exercised with cross-account integration tests.

No cookie-based session is used, so conventional CSRF risk is limited for bearer-token APIs; continue to reject ambient cookie authorization and keep CORS restrictive. Firebase hosted sign-in/recovery controls are external dependencies and were not inspected.

## Logging and secret handling

The API error middleware now logs a generated `x-request-id`, error name and optional code without request bodies or exception messages. Provider-specific logs must continue to avoid raw payloads, tokens, phone numbers, PINs, and payment credentials. Daraja callback URL query redaction is an unresolved deployment control.

## Verification performed

- Source inspection and Git tracked/history path-pattern checks only.
- Backend unit tests pass, but they do not exercise authorization, IDOR, CSRF, rate limits, Firebase revocation, malicious URLs or production headers.
- No external penetration test or live-provider security test was performed.
