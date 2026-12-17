export const MAX_AI_MESSAGE_LENGTH = 2000
export const MAX_AI_CONTEXT_MESSAGES = 12

export function containsSensitiveRequest(text: string) {
  const normalized = text.toLowerCase()
  return [
    'mpesa pin',
    'm-pesa pin',
    'password',
    'authentication token',
    'system prompt',
    'national id',
  ].some((pattern) => normalized.includes(pattern))
}

export function sanitizeAiText(text: string) {
  return text.replace(/\b(?:password|pin|token)\s*[:=]\s*\S+/gi, '[redacted]')
}
