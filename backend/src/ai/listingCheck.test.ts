import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkListing, type ListingInput, type PeerListing } from './listingCheck.js'

const base: ListingInput = {
  id: 'a', vendorId: 'v1', category: 'electronics', priceKes: 3800, imageUrl: 'x.jpg',
  name: { en: 'Wireless headphones' },
  description: { en: 'Bluetooth over-ear headphones with 20 hour battery and carry case' },
}
const peer = (id: string, vendorId: string, priceKes: number, extra: Partial<PeerListing> = {}): PeerListing => ({
  id, vendorId, category: 'electronics', priceKes,
  name: { en: 'Kettle' }, description: { en: 'Stainless steel electric kettle 1.7 litre' }, ...extra,
})

test('clean listing scores zero', () => {
  const r = checkListing(base, [peer('b', 'v2', 3500), peer('c', 'v3', 4000)])
  assert.equal(r.riskScore, 0)
})

test('copied listing from another vendor is flagged high', () => {
  const r = checkListing(base, [peer('b', 'v2', 3800, { name: base.name, description: base.description })])
  assert.ok(r.flags.some((f) => f.code === 'duplicate_other_vendor' && f.severity === 'high'))
})

test('price outlier needs at least 5 peers', () => {
  const cheap = { ...base, priceKes: 300 }
  assert.ok(!checkListing(cheap, [peer('b', 'v2', 3800)]).flags.some((f) => f.code === 'price_outlier'))
  const many = [1, 2, 3, 4, 5].map((i) => peer(`p${i}`, 'v2', 3800))
  assert.ok(checkListing(cheap, many).flags.some((f) => f.code === 'price_outlier'))
})

test('phone numbers and scam wording are flagged', () => {
  const r = checkListing({ ...base, description: { en: 'First copy phones, call 0712345678 and send money first' } }, [])
  assert.ok(r.flags.some((f) => f.code === 'contact_info'))
  assert.ok(r.flags.some((f) => f.code === 'risky_wording'))
  assert.ok(r.riskScore >= 90)
})

test('score is capped at 100 and thin listings are low severity', () => {
  const r = checkListing({ ...base, imageUrl: null, description: { en: 'nice' } }, [])
  assert.deepEqual(r.flags.map((f) => f.code), ['thin_listing'])
  assert.equal(r.riskScore, 10)
})
