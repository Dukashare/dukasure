import { ApiError } from './api'
import type { MessageKey } from '@/locales'

export type UserFacingError = { key: MessageKey } | { message: string }

export function toUserFacingError(error: unknown, fallback: MessageKey): UserFacingError {
  if (error instanceof ApiError) {
    if (error.status >= 500) return { key: 'serverErrorRetry' }
    if (error.status === 401) return { key: 'sessionExpired' }
    if (error.status === 429) return { key: 'tooManyRequests' }
    return { message: error.message }
  }
  if (error instanceof TypeError) return { key: 'networkRetry' }
  return { key: fallback }
}

export function formatUserFacingError(
  error: UserFacingError,
  translate: (key: MessageKey) => string,
): string {
  return 'key' in error ? translate(error.key) : error.message
}
