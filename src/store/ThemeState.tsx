import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  isThemePreference,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
  type ResolvedTheme,
  type ThemePreference,
  type ThemeStorage,
} from '@/lib/theme'

type ThemeContextValue = {
  preference: ThemePreference
  theme: ResolvedTheme
  setPreference: (preference: ThemePreference) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function browserStorage(): ThemeStorage {
  return {
    getItem: (key) => window.localStorage.getItem(key),
    setItem: (key, value) => window.localStorage.setItem(key, value),
  }
}

function getInitialPreference(): ThemePreference {
  if (typeof document !== 'undefined') {
    const bootstrapped = document.documentElement.dataset.themePreference
    if (isThemePreference(bootstrapped)) return bootstrapped
  }
  if (typeof window === 'undefined') return 'light'
  return readThemePreference(browserStorage())
}

function getInitialTheme(): ResolvedTheme {
  if (typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark') return 'dark'
  return 'light'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState(getInitialPreference)
  const [theme, setTheme] = useState<ResolvedTheme>(getInitialTheme)

  const setPreference = useCallback((next: ThemePreference) => {
    saveThemePreference(next, browserStorage())
    setPreferenceState(next)
  }, [])

  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    let transitionTimer: number | undefined

    function applyTheme() {
      const nextTheme = resolveTheme(preference, media?.matches ?? false)
      root.dataset.themePreference = preference
      if (root.dataset.theme !== nextTheme) {
        root.classList.add('theme-transition')
        window.clearTimeout(transitionTimer)
        transitionTimer = window.setTimeout(() => root.classList.remove('theme-transition'), 200)
      }
      root.dataset.theme = nextTheme
      root.classList.toggle('dark', nextTheme === 'dark')
      setTheme(nextTheme)

      const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
      themeColor?.setAttribute('content', nextTheme === 'dark' ? '#090E1A' : '#080B31')
    }

    applyTheme()
    if (preference === 'system') media?.addEventListener('change', applyTheme)
    return () => {
      if (preference === 'system') media?.removeEventListener('change', applyTheme)
      window.clearTimeout(transitionTimer)
    }
  }, [preference])

  const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme, setPreference])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used within a ThemeProvider')
  return context
}
