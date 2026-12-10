/**
 * dispute-brief-v1: turns a dispute and its order history into a short case brief
 * for the operations reviewer. Advisory only; a person resolves every dispute.
 */
export const BRIEF_VERSION = 'dispute-brief-v1'

export type DisputeBriefInput = {
  dispute: { reasonCode: string; details: string; createdAt: string }
  order: { amountKes: number; orderStatus: string; createdAt: string }
  events: { toStatus: string | null; at: string }[]
  vendor: { orders: number; disputed: number }
  buyer: { orders: number; disputed: number }
}

export type Brief = {
  modelVersion: string
  headline: string
  timeline: string[]
  signals: { code: string; detail: string }[]
  questions: string[]
}

const QUESTIONS: Record<string, string[]> = {
  not_delivered: ['Ask the courier or vendor for proof of handoff (delivery code, photo, time).', 'Confirm the delivery pin matches the address the buyer gave.'],
  not_as_described: ['Ask the buyer for photos of the item as received.', 'Compare the photos with the listing images and description.'],
  damaged: ['Ask for photos of the item and its packaging.', 'Check whether damage is visible in the vendor dispatch photo, if any.'],
  missing_items: ['Compare the order lines with what the buyer says arrived.', 'Ask the vendor for packing proof.'],
  other: ['Ask the buyer to describe the expected outcome.'],
}

const HOUR = 3_600_000
const pct = (n: number, d: number) => (d === 0 ? 0 : Math.round((n / d) * 100))
const hours = (from: string, to: string) => (new Date(to).getTime() - new Date(from).getTime()) / HOUR

export function buildBrief(input: DisputeBriefInput): Brief {
  const { dispute, order, events, vendor, buyer } = input
  const signals: Brief['signals'] = []

  const delivered = events.find((e) => e.toStatus === 'delivered')
  if (dispute.reasonCode === 'not_delivered' && delivered) {
    signals.push({ code: 'delivery_recorded', detail: `Buyer says not delivered, but the order was marked delivered ${Math.round(hours(delivered.at, dispute.createdAt))}h before the dispute.` })
  }
  if (hours(order.createdAt, dispute.createdAt) < 1) {
    signals.push({ code: 'opened_very_early', detail: 'Dispute opened within an hour of placing the order.' })
  }
  if (vendor.orders >= 5 && pct(vendor.disputed, vendor.orders) >= 20) {
    signals.push({ code: 'vendor_dispute_rate', detail: `Vendor dispute rate is ${pct(vendor.disputed, vendor.orders)}% over ${vendor.orders} orders.` })
  }
  if (buyer.disputed >= 3 && pct(buyer.disputed, buyer.orders) >= 30) {
    signals.push({ code: 'buyer_repeat_disputes', detail: `Buyer has opened ${buyer.disputed} disputes in ${buyer.orders} orders.` })
  }
  if (order.amountKes >= 10_000) {
    signals.push({ code: 'high_value', detail: `High-value order (KES ${order.amountKes}); consider a second reviewer.` })
  }
  if (dispute.details.trim().length < 30) {
    signals.push({ code: 'thin_details', detail: 'Buyer gave very little detail; ask for more before deciding.' })
  }

  const timeline = events.map((e) => `${e.at}: ${e.toStatus ?? 'event'}`)
  const headline = `${dispute.reasonCode.replace(/_/g, ' ')} dispute on a KES ${order.amountKes} order (${order.orderStatus}), `
    + `${signals.length ? `${signals.length} point(s) to check` : 'no automated concerns'}.`

  return { modelVersion: BRIEF_VERSION, headline, timeline, signals, questions: QUESTIONS[dispute.reasonCode] ?? QUESTIONS.other }
}
