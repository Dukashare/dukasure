# Refund and vendor payout workflows

**Status: BLOCKED / NOT STARTED.** This document describes the required controlled workflow; it does not claim an implemented provider capability.

## Current source state

- No refund initiation/status/callback route, refund table, or provider reversal client exists in `backend/src`.
- No vendor payout request/service, payout table, provider payout client, or available-balance calculation exists.
- `escrow_holds.status` and order/payment status enums include refunded values, but this is not a refund workflow.
- Dispute resolution returns HTTP 503 pending provider-confirmed refund and payout implementations.
- Daraja client currently implements OAuth and STK Push only. The supported provider operations, merchant eligibility, callbacks, reversal policy, and settlement constraints have not been verified against current Safaricom documentation or the merchant account.

## Required refund state machine

Use durable states such as `requested -> submitted -> confirmed` or `failed/unknown`; only provider confirmation may reach `confirmed`. A timeout must remain `unknown` and be reconciled before retry. Persist requested amount, currency, order/payment, authorized actor and reason, idempotency key, provider request/reference, callback/query evidence, and timestamps. Enforce cumulative confirmed plus in-flight refunds not exceeding captured funds, under a transaction that locks payment/escrow and refund aggregate. Partial refund policy must be explicit. Post a compensating balanced journal batch only when provider outcome is confirmed; never edit original entries. Do not guess whether a provider reversal is available for a given transaction.

## Required payout state machine

Maintain auditable pending, held, available, reserved, paid and failed amounts derived from posted journals. Eligibility must exclude held/frozen/disputed/refunded orders and require a completed delivery/release decision. An authorized operations action creates a durable idempotent payout request and reserves funds atomically before provider submission. Provider timeout remains unknown and must not submit a second payout until queried/reconciled. Confirmed settlement posts balanced entries; failure releases reservation only after authoritative failure. Include vendor identity/account verification, limits, dual control, and immutable operator audit.

## Required safety tests

Test duplicate requests, partial/full amount bounds, concurrent refunds and payouts, dispute race, provider rejection, timeout/unknown, duplicate/conflicting callbacks, callback before request persistence, status query recovery, and exact ledger reversals against PostgreSQL and the provider sandbox. Mock responses may support unit tests but do not count as provider integration evidence.

## External dependencies and launch blockers

1. Verify currently supported Daraja refund/reversal and B2C or other settlement APIs, eligibility and request/callback formats using current official provider materials and the merchant's Safaricom account.
2. Obtain isolated staging credentials, registered callback endpoints and settlement accounts.
3. Implement operations authorization, audit, idempotency, status lookup and provider-confirmed callbacks.
4. Reconcile sandbox provider records with journal and escrow/payout state, then document live-money controls separately.

Until those items are closed, keep refunds, payouts and escrow release unavailable and do not represent stored status fields as returned money.
