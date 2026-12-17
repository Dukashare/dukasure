# Monitoring and incident response

## Current state

- Health endpoint checks PostgreSQL only.
- API errors now include a generated request ID in response and sanitized structured log fields (request ID, error name/code).
- Database pool errors are logged, but not sent to an alerting system.
- Payment callbacks write audit rows and unmatched callbacks enter an inbox, but no reconciliation alert or worker exists.
- Cohere failures return a safe unavailable response; no provider failure/cost dashboard exists.
- No SMS/email/push delivery provider or retry queue exists.
- Backup schedule, restore test, uptime monitor, metrics backend and alert routing are not configured in source.

## Required operational controls

Before launch configure external uptime checks, API latency/error monitoring, PostgreSQL availability/connection saturation, payment pending-age and callback mismatch alerts, escrow reconciliation alerts, Cohere error/token-spend alerts, and notification outbox failure alerts when those systems exist. Redact authorization headers, callback query tokens, phone numbers, addresses, payment payloads, PINs, service credentials and unnecessary identity data.

Use request IDs to correlate API logs with support/payment records. Preserve provider references and immutable audit IDs without logging full callback payloads. Establish on-call ownership, severity levels, escalation contacts, a payment discrepancy playbook, security incident process, and customer communication template.

## Incident actions

1. **Payment uncertainty:** disable new payment initiation if needed; do not retry or release funds; reconcile provider record, payment row, callback inbox, journal and escrow; record operator/audit evidence.
2. **Suspected credential exposure:** disable/rotate the credential at its issuer, remove it from deployment, inspect access logs and Git history, preserve incident evidence, notify the security owner.
3. **Database outage:** stop financial mutations, preserve retry/idempotency keys, restore service from approved backup, reconcile in-flight payments before resuming.
4. **AI outage:** disable AI service or keep safe 503; never substitute fabricated catalogue/payment facts.

Backup restore and incident exercises have not been performed; assign owners and record dated evidence before launch.
