export const MAX_AI_MESSAGE_LENGTH = 2000
export const MAX_AI_CONTEXT_MESSAGES = 12
export const AI_SENSITIVE_MESSAGE_PLACEHOLDER = '[Sensitive request withheld from conversation storage]'

const outOfScopePatterns = [
  /\b(?:programming|coding|code review|debug(?:ging)?|python|javascript|typescript|shell command)\b/i,
  /\b(?:homework|essay|exam|school assignment|teach me|solve this|math problem|calculus|kazi ya shule|hesabu|insha)\b/i,
  /\b(?:medical|health advice|diagnos(?:e|is)|symptom|treatment|prescription|medicine dosage|headache|disease|illness|medication|treat my|ushauri wa afya|dalili|dawa|matibabu|daktari)\b/i,
  /\b(?:legal advice|lawyer|lawsuit|court case|sue|financial advice|investment advice|invest in|cryptocurrency|crypto|bitcoin|stock market|forex|tax advice|politic(?:s|al)|election|vote|candidate|movie|film|song|podcast|celebrity|trivia|joke|poem|fiction|general research|internet research|siasa|uchaguzi|filamu|wimbo|utani|shairi)\b/i,
]

const marketplacePatterns = [
  /\b(?:dukasure|marketplace|catalog(?:ue)?|product|vendor|seller|buyer|listing|stock|inventory|moq|price|kes|shillings?|order|payment|m-?pesa|escrow|delivery|shipment|otp|refund|dispute|support|checkout|verification|verified purchase|review|rating|quality grade|earnings|settlement|policy|account|sign in|sign up|register)\b/i,
  /\b(?:bidhaa|duka|muuzaji|mnunuzi|orodha|mauzo|kuuza|uuzaji|kujiandikisha|mapato|agizo|malipo|m-pesa|bei|gharama|uhifadhi|usafirishaji|utoaji|marejesho|mzozo|msaada|akaunti|usajili|thibitisho|nunua|kununua)\b/i,
]

const shoppingIntentPattern = /\b(?:find|search(?: for)?|compare|recommend|browse|buy|shop for|looking for|show me|need|want|natafuta|nunua|kununua)\b/i
const productTermPattern = /\b(?:item|goods?|product|laptop|computer|tablet|phone|mobile|headphones?|earbuds?|headset|charger|television|tv|camera|monitor|printer|speaker|keyboard|mouse|dress|shoes|clothes|fashion|furniture|sofa|table|chair|appliance|kitchen|grocery|food|beauty|skincare|cosmetics?|toy|baby|bag|watch|electronics|gift|book|kettle|rice cooker|washing machine|refrigerator|fridge|microwave|blender|lamp|bed|mattress|shirt|jacket|viatu|simu|nguo|vifaa|kitabu|meza|kiti|chakula|mavazi|friji|runinga)\b/i
const greetingPattern = /^(?:hi|hello|hey|habari|hujambo|salaam|asalaam(?:u)? alaikum)[!.?\s]*$/i
const continuationPattern = /^(?:yes|no|okay|ok|thanks?|please|that one|the first one|the second one|under\s+\w+|more details|tell me more|ndiyo|hapana|sawa|asante)[!.?,\s]*$/i
const productAvailabilityPattern = /\b(?:do you have|available|availability|for sale|do you sell|unauza|mnauza|bei ya)\b/i
const explicitSupportRequestPattern = /\b(?:(?:create|open|raise|submit|make|file)\s+(?:a\s+)?(?:human\s+)?(?:support|help)(?:\s+ticket|\s+request)?|(?:contact|connect|speak|talk|escalate)\b.{0,30}\b(?:support|human|agent|operator)|human support|support agent|support ticket|customer support|help desk|human operator)\b/i
const explicitSwahiliSupportRequestPattern = /\b(?:nifungulie tiketi|fungua tiketi|naomba msaada wa binadamu|nataka kuwasiliana na msaada|niunganishe na mtu)\b/i

export function isOutOfScopeRequest(text: string, recentHistory: string[] = []) {
  if (outOfScopePatterns.some((pattern) => pattern.test(text))) return true
  if (greetingPattern.test(text)) return false
  if (marketplacePatterns.some((pattern) => pattern.test(text))) return false
  if (shoppingIntentPattern.test(text) && productTermPattern.test(text)) return false
  if (productTermPattern.test(text) && productAvailabilityPattern.test(text)) return false
  if (continuationPattern.test(text) && recentHistory.some((item) => marketplacePatterns.some((pattern) => pattern.test(item)))) {
    return false
  }
  return true
}

export function isExplicitSupportRequest(text: string) {
  return explicitSupportRequestPattern.test(text) || explicitSwahiliSupportRequestPattern.test(text)
}

export function containsSensitiveRequest(text: string) {
  return /\b(?:m-?pesa.{0,20}pin|pin.{0,20}m-?pesa|password|nenosiri|authentication token|token|credential|secret|api key|private key|access key|system prompt|national id|kitambulisho)\b/i.test(text)
}

export function sanitizeAiMessageForStorage(text: string) {
  return containsSensitiveRequest(text) ? AI_SENSITIVE_MESSAGE_PLACEHOLDER : text
}

export function sanitizeAiText(text: string) {
  return text.replace(/\b(?:password|pin|token)\s*[:=]\s*\S+/gi, '[redacted]')
}
