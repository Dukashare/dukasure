import { en, type MessageKey } from './en'
import { sw } from './sw'

export type Locale = 'en' | 'sw'
export type { MessageKey }

const tables = { en, sw }

export function translate(locale: Locale, key: MessageKey, vars?: Record<string, string | number>) {
  const raw = tables[locale][key] ?? en[key]
  if (!vars) return raw
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''))
}
