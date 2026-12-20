import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/store/ThemeState'

export function ThemePreferenceControl() {
  const { theme, setPreference } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setPreference(isDark ? 'light' : 'dark')}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-[var(--glass-control)] text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  )
}
