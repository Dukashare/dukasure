# Production launch checklist

Launch decision: **NO-GO for real-money transactions** until every P0 item below is verified and signed by the named business/technical owners.

## Engineering and security

- [ ] Production domain, HTTPS, exact CORS origin and Firebase authorized domains verified.
- [ ] Firebase account recovery, abuse controls, revocation and operations account MFA verified in production tenant.
- [ ] Shared rate limiting and distributed abuse tests in place.
- [ ] Cross-account buyer/vendor/admin authorization and IDOR tests pass against PostgreSQL.
- [ ] Secret scanner passes; all provider credentials are rotated, server-side and least privilege.
- [ ] No sensitive callback URL/token appears in Render/proxy logs.
- [ ] All core buyer/vendor/admin actions map to real working APIs; unavailable features are hidden or clearly disabled.

## Payments and database

- [ ] Daraja production credentials, callback URL and Safaricom approval confirmed by authorized owner.
- [ ] Callback authenticity/reconciliation design reviewed with Safaricom; duplicate, delayed and unknown callbacks verified.
- [ ] Balanced immutable ledger, refund and payout workflows are implemented and independently reviewed.
- [ ] Delivery OTP, dispute freeze, race-safe auto-release and refund states have PostgreSQL concurrency tests.
- [ ] Stock reservations expire only after authoritative safe payment state.
- [ ] Migration 010 precondition checked; migrations tested against production-like snapshot.
- [ ] Automated backup/PITR configured; restoration to isolated DB tested and dated.

## Operations and customer care

- [ ] Vendor verification and listing moderation owners/process documented.
- [ ] Customer support queue has operator ownership, response expectations and escalation path.
- [ ] Refund/dispute procedures and payment discrepancy investigation are staffed.
- [ ] Terms, privacy notice, retention/deletion policy and required legal review completed by qualified reviewers. This checklist does not assert legal or regulatory compliance.
- [ ] Monitoring, alerts, uptime check, on-call and incident response have been exercised.
- [ ] Rollback plan and production smoke-test owner assigned.

## Final smoke test

- [ ] Register/sign in and recover account using production-approved flow.
- [ ] Browse approved listings and verify price/stock from API.
- [ ] Complete a sandbox/approved low-risk payment flow only after financial controls are signed off.
- [ ] Confirm payment state from backend evidence; verify orders remain isolated across two buyer accounts.
- [ ] Verify support ticket, notifications actually delivered only when provider confirms, and admin audit trail.
- [ ] Record release ID, migration version, test evidence, approvers and GO/NO-GO decision.
