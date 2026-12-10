import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildBrief, type DisputeBriefInput } from './disputeBrief.js'

const base: DisputeBriefInput = {
  dispute: { reasonCode: 'not_as_described', details: 'The kettle arrived with a cracked lid and wrong colour.', createdAt: '2026-12-05T10:00:00Z' },
  order: { amountKes: 3950, orderStatus: 'disputed', createdAt: '2026-12-01T10:00:00Z' },
  events: [{ toStatus: 'delivered', at: '2026-12-04T10:00:00Z' }],
  vendor: { orders: 10, disputed: 0 }, buyer: { orders: 4, disputed: 0 },
}

test('clean case has no signals and reason-specific questions', () => {
  const b = buildBrief(base)
  assert.equal(b.signals.length, 0)
  assert.match(b.questions[0], /photos/)
})

test('not_delivered contradicting a delivered event is flagged', () => {
  const b = buildBrief({ ...base, dispute: { ...base.dispute, reasonCode: 'not_delivered' } })
  assert.ok(b.signals.some((s) => s.code === 'delivery_recorded'))
})

test('vendor and buyer patterns need enough history', () => {
  assert.equal(buildBrief({ ...base, vendor: { orders: 3, disputed: 3 } }).signals.length, 0)
  const b = buildBrief({ ...base, vendor: { orders: 10, disputed: 3 }, buyer: { orders: 6, disputed: 4 } })
  assert.deepEqual(b.signals.map((s) => s.code), ['vendor_dispute_rate', 'buyer_repeat_disputes'])
})

test('early, high value and thin disputes are flagged', () => {
  const b = buildBrief({ ...base, dispute: { ...base.dispute, details: 'bad', createdAt: '2026-12-01T10:30:00Z' }, order: { ...base.order, amountKes: 15000 } })
  assert.deepEqual(b.signals.map((s) => s.code).sort(), ['high_value', 'opened_very_early', 'thin_details'])
})
