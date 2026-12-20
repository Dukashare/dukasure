import type { Locale } from '@/locales'

export function formatKes(amount: number) {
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
