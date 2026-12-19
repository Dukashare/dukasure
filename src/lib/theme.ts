export type ThemePreference = 'system' | 'light' | 'dark'
export type ResolvedTheme = Exclude<ThemePreference, 'system'>

export const THEME_STORAGE_KEY = 'dukasure-theme-preference'

export type ThemeStorage = Pick<Storage, 'getItem' | 'setItem'>

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

export function readThemePreference(storage: ThemeStorage): ThemePreference {
  try {
    const preference = storage.getItem(THEME_STORAGE_KEY)
    return isThemePreference(preference) ? preference : 'system'
  } catch {
    return 'system'
  }
}

export function saveThemePreference(preference: ThemePreference, storage: ThemeStorage) {
  try {
    storage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Theme changes still apply when browser storage is unavailable.
  }
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark ? 'dark' : 'light'
  return preference
}
