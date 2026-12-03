import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  applyEvent,
  createOrder,
  must,
  type Address,
  type OrderRecord,
} from './orderState.ts'

const address: Address = {
  name: 'Jane Achieng',
  phone: '0712345678',
  area: 'Kilimani',
  line: 'Argwings Kodhek Road',
  city: 'Nairobi',
}

function pending(): OrderRecord {
  return createOrder({
    id: 'DS-10001',
    lines: [{ productId: 'headphones', quantity: 1, unitKes: 3800 }],
    amountKes: 3950,
    deliveryKes: 150,
    mpesaPhone: '0712345678',
    address,
    createdAt: '2026-12-03T08:00:00.000Z',
  })
}

function held() {
  return must(
    applyEvent(pending(), { type: 'payment_callback', success: true, callbackId: 'cb-1' }, '2026-12-03T08:01:00.000Z'),
  )
}

test('a failed M-Pesa callback does not mark an order paid', () => {
  const result = applyEvent(pending(), { type: 'payment_callback', success: false, callbackId: 'cb-fail' }, '2026-12-03T08:01:00.000Z')
  assert.equal(result.ok, false)
  assert.equal(result.order.status, 'pending_payment')
  assert.equal(result.order.audit.length, 0)
})

test('an unpaid order can be cancelled but cannot be paid afterward', () => {
  const cancelled = must(applyEvent(pending(), { type: 'cancel' }, '2026-12-03T08:01:00.000Z'))
  assert.equal(cancelled.status, 'cancelled')
  assert.equal(cancelled.audit.some((entry) => entry.financial), false)
  const callback = applyEvent(cancelled, { type: 'payment_callback', success: true, callbackId: 'cb-late' }, '2026-12-03T08:02:00.000Z')
  assert.equal(callback.ok, false)
  if (!callback.ok) assert.equal(callback.error, 'not_awaiting_payment')
})

test('a successful callback holds funds once and is idempotent', () => {
  const first = applyEvent(pending(), { type: 'payment_callback', success: true, callbackId: 'cb-1' }, '2026-12-03T08:01:00.000Z')
  assert.equal(first.ok, true)
  assert.equal(first.order.status, 'funds_held')
  const financial = first.order.audit.filter((entry) => entry.financial)
  assert.deepEqual(
    financial.map((entry) => entry.to),
    ['payment_confirmed', 'funds_held'],
  )
  const replay = applyEvent(first.order, { type: 'payment_callback', success: true, callbackId: 'cb-1' }, '2026-12-03T08:02:00.000Z')
  assert.equal(replay.ok, true)
  assert.equal(replay.order.audit.length, first.order.audit.length)
  const failedReplay = applyEvent(first.order, { type: 'payment_callback', success: false, callbackId: 'cb-1' }, '2026-12-03T08:03:00.000Z')
  assert.equal(failedReplay.order.status, 'funds_held')
})

test('funds cannot be released twice', () => {
  let order = held()
  order = must(applyEvent(order, { type: 'start_preparing' }, '2026-12-03T09:00:00.000Z'))
  order = must(applyEvent(order, { type: 'dispatch', otp: '4821' }, '2026-12-03T10:00:00.000Z'))
  order = must(applyEvent(order, { type: 'confirm_handover', otp: '4821' }, '2026-12-03T12:00:00.000Z'))
  order = must(applyEvent(order, { type: 'release', source: 'buyer' }, '2026-12-03T12:05:00.000Z'))
  const again = applyEvent(order, { type: 'release', source: 'auto' }, '2026-12-06T12:00:00.000Z')
  assert.equal(again.ok, false)
  if (!again.ok) assert.equal(again.error, 'already_released')
  assert.equal(order.releaseCount, 1)
})

test('a dispute blocks automatic release until resolution', () => {
  let order = held()
  order = must(applyEvent(order, { type: 'start_preparing' }, '2026-12-03T09:00:00.000Z'))
  order = must(applyEvent(order, { type: 'dispatch', otp: '4821' }, '2026-12-03T10:00:00.000Z'))
  order = must(applyEvent(order, { type: 'confirm_handover', otp: '4821' }, '2026-12-03T12:00:00.000Z'))
  order = must(applyEvent(order, { type: 'open_dispute', reason: 'not_as_described' }, '2026-12-03T13:00:00.000Z'))
  const blocked = applyEvent(order, { type: 'release', source: 'auto' }, '2026-12-08T12:00:00.000Z')
  assert.equal(blocked.ok, false)
  if (!blocked.ok) assert.equal(blocked.error, 'dispute_blocks_release')
  const refunded = must(applyEvent(order, { type: 'resolve', favor: 'buyer' }, '2026-12-04T09:00:00.000Z'))
  assert.equal(refunded.status, 'refunded')
  assert.equal(refunded.releaseCount, 0)
})

test('delivery OTP is recorded as evidence and a wrong code is rejected', () => {
  let order = held()
  order = must(applyEvent(order, { type: 'start_preparing' }, '2026-12-03T09:00:00.000Z'))
  order = must(applyEvent(order, { type: 'dispatch', otp: '4821' }, '2026-12-03T10:00:00.000Z'))
  const wrong = applyEvent(order, { type: 'confirm_handover', otp: '0000' }, '2026-12-03T12:00:00.000Z')
  assert.equal(wrong.ok, false)
  assert.equal(wrong.order.otpEvidence, null)
  const confirmed = must(applyEvent(order, { type: 'confirm_handover', otp: '4821' }, '2026-12-03T12:00:00.000Z'))
  assert.equal(confirmed.otpEvidence?.otp, '4821')
  assert.equal(confirmed.publishedReleaseAt, '2026-12-06T12:00:00.000Z')
})

test('auto-release uses the published deadline and records one financial release', () => {
  let order = held()
  order = must(applyEvent(order, { type: 'start_preparing' }, '2026-12-03T09:00:00.000Z'))
  order = must(applyEvent(order, { type: 'dispatch', otp: '4821' }, '2026-12-03T10:00:00.000Z'))
  order = must(applyEvent(order, { type: 'confirm_handover', otp: '4821' }, '2026-12-03T12:00:00.000Z'))
  const early = applyEvent(order, { type: 'release', source: 'auto' }, '2026-12-04T12:00:00.000Z')
  assert.equal(early.ok, false)
  if (!early.ok) assert.equal(early.error, 'release_not_due')
  const released = must(applyEvent(order, { type: 'release', source: 'auto' }, order.publishedReleaseAt!))
  assert.equal(released.status, 'released')
  assert.equal(released.audit.filter((entry) => entry.reason === 'auto_released').length, 1)
})
