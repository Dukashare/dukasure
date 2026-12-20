import type { Locale } from '@/locales'

export const DISPLAY_CURRENCY_KEY = 'dukasure-display-currency'
export const KES_PER_USD = 130.19
export type DisplayCurrency = 'KES' | 'USD'

export function readDisplayCurrency(): DisplayCurrency {
  try {
    return window.localStorage.getItem(DISPLAY_CURRENCY_KEY) === 'USD' ? 'USD' : 'KES'
  } catch {
    return 'KES'
  }
}

export function formatKes(amount: number) {
  if (readDisplayCurrency() === 'USD') {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount / KES_PER_USD)
  }
  return `KES ${amount.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatWhen(iso: string, locale: Locale) {
  const intlLocale: Record<Locale, string> = { en: 'en-KE', sw: 'sw-KE', es: 'es', fr: 'fr', it: 'it', pt: 'pt', de: 'de', ar: 'ar', hi: 'hi', zh: 'zh-CN', ja: 'ja' }
  return new Intl.DateTimeFormat(intlLocale[locale], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function formatPhone(phone: string) {
  const digits = phone.replace(/\s/g, '')
  if (/^0\d{9}$/.test(digits)) return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
  return phone
}

export function isKePhone(value: string) {
  const digits = value.replace(/\s/g, '')
  return /^0[17]\d{8}$/.test(digits)
}

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}
