export const MAX_AI_MESSAGE_LENGTH = 2000
export const MAX_AI_CONTEXT_MESSAGES = 12
export const AI_SENSITIVE_MESSAGE_PLACEHOLDER = '[Sensitive request withheld from conversation storage]'

const explicitSupportRequestPattern = /\b(?:(?:create|open|raise|submit|make|file)\s+(?:a\s+)?(?:human\s+)?(?:support|help)(?:\s+ticket|\s+request)?|(?:contact|connect|speak|talk|escalate)\b.{0,30}\b(?:support|human|agent|operator)|human support|support agent|support ticket|customer support|help desk|human operator)\b/i
const explicitSwahiliSupportRequestPattern = /\b(?:nifungulie tiketi|fungua tiketi|naomba msaada wa binadamu|nataka kuwasiliana na msaada|niunganishe na mtu)\b/i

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
