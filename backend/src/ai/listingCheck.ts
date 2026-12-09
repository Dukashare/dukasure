/**
 * rules-v1: explainable pre-check for the operations moderation queue.
 * Advisory only. It never approves or rejects; a human decides every listing.
 * Replace with a trained model once moderation_events holds enough labelled decisions.
 */
export const MODEL_VERSION = 'rules-v1'

export type ListingInput = {
  id: string
  vendorId: string
  category: string
  priceKes: number
  name: { en?: string; sw?: string }
  description: { en?: string; sw?: string }
  imageUrl: string | null
}

export type PeerListing = Pick<ListingInput, 'id' | 'vendorId' | 'category' | 'priceKes' | 'name' | 'description'>

export type Flag = {
  code: 'duplicate_other_vendor' | 'duplicate_same_vendor' | 'price_outlier'
    | 'contact_info' | 'risky_wording' | 'thin_listing'
  severity: 'low' | 'medium' | 'high'
  detail: string
}

export type CheckResult = { riskScore: number; flags: Flag[]; modelVersion: string }

const STOP = new Set(['the', 'a', 'an', 'and', 'or', 'for', 'of', 'in', 'with', 'to', 'na', 'ya', 'wa', 'kwa'])
const WEIGHT = { low: 10, medium: 25, high: 45 } as const
const RISKY = /\b(replica|fake|first copy|master copy|copy 1:1|clone|send money first|pay first|deposit first|western union)\b/i
const PHONE = /(?:\+?254|\b0)[17]\d{8}\b/
const OFF_PLATFORM = /\b(whatsapp|telegram|dm me|call me|inbox me|pay direct)\b/i

export function text(value: { en?: string; sw?: string }) {
  return `${value.en ?? ''} ${value.sw ?? ''}`.trim()
}

export function tokens(value: string) {
  return new Set(
    value.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter((t) => t.length > 1 && !STOP.has(t)),
  )
}

export function jaccard(a: Set<string>, b: Set<string>) {
  if (a.size === 0 || b.size === 0) return 0
  let shared = 0
  for (const t of a) if (b.has(t)) shared += 1
  return shared / (a.size + b.size - shared)
}

export function median(values: number[]) {
  const sorted = [...values].sort((x, y) => x - y)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

export function checkListing(listing: ListingInput, peers: PeerListing[]): CheckResult {
  const flags: Flag[] = []
  const own = tokens(`${text(listing.name)} ${text(listing.description)}`)
  const others = peers.filter((p) => p.id !== listing.id)

  let bestOther = { score: 0, id: '' }
  let bestSame = { score: 0, id: '' }
  for (const peer of others) {
    const score = jaccard(own, tokens(`${text(peer.name)} ${text(peer.description)}`))
    const slot = peer.vendorId === listing.vendorId ? bestSame : bestOther
    if (score > slot.score) { slot.score = score; slot.id = peer.id }
  }
  if (bestOther.score >= 0.8) {
    flags.push({ code: 'duplicate_other_vendor', severity: 'high',
      detail: `${Math.round(bestOther.score * 100)}% text overlap with listing ${bestOther.id} from another vendor (possible copied listing).` })
  }
  if (bestSame.score >= 0.85) {
    flags.push({ code: 'duplicate_same_vendor', severity: 'medium',
      detail: `${Math.round(bestSame.score * 100)}% text overlap with the vendor's own listing ${bestSame.id}.` })
  }

  const prices = others.filter((p) => p.category === listing.category).map((p) => p.priceKes)
  if (prices.length >= 5) {
    const mid = median(prices)
    const ratio = listing.priceKes / mid
    if (ratio < 0.35 || ratio > 3) {
      flags.push({ code: 'price_outlier', severity: ratio < 0.35 ? 'high' : 'low',
        detail: `KES ${listing.priceKes} is ${ratio.toFixed(2)}x the category median of KES ${Math.round(mid)} (${prices.length} peers).` })
    }
  }

  const body = `${text(listing.name)} ${text(listing.description)}`
  if (PHONE.test(body) || OFF_PLATFORM.test(body)) {
    flags.push({ code: 'contact_info', severity: 'high', detail: 'Listing text contains a phone number or asks buyers to deal off-platform.' })
  }
  const risky = body.match(RISKY)
  if (risky) {
    flags.push({ code: 'risky_wording', severity: 'high', detail: `Wording associated with counterfeits or advance-payment scams: "${risky[0]}".` })
  }

  const desc = text(listing.description)
  if (desc.length < 20 || !listing.imageUrl) {
    flags.push({ code: 'thin_listing', severity: 'low',
      detail: `${!listing.imageUrl ? 'No image. ' : ''}${desc.length < 20 ? 'Description under 20 characters.' : ''}`.trim() })
  }

  const riskScore = Math.min(100, flags.reduce((sum, f) => sum + WEIGHT[f.severity], 0))
  return { riskScore, flags, modelVersion: MODEL_VERSION }
}
