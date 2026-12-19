import { Monitor, Moon, Sun } from 'lucide-react'
import { isThemePreference } from '@/lib/theme'
import { useT } from '@/store/AppState'
import { useTheme } from '@/store/ThemeState'

export function ThemePreferenceControl() {
  const { preference, theme, setPreference } = useTheme()
  const t = useT()
  const Icon = preference === 'system' ? Monitor : theme === 'dark' ? Moon : Sun
  const selectedLabel = t(preference === 'system' ? 'themeSystem' : preference === 'dark' ? 'themeDark' : 'themeLight')

  return (
    <label
      title={`${t('themePreference')}: ${selectedLabel}`}
      className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-line bg-[var(--glass-control)] text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-card focus-within:ring-2 focus-within:ring-primary"
    >
      <Icon size={18} aria-hidden="true" />
      <select
        aria-label={t('themePreference')}
        value={preference}
        onChange={(event) => {
          if (isThemePreference(event.target.value)) setPreference(event.target.value)
        }}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        <option value="system">{t('themeSystem')}</option>
        <option value="light">{t('themeLight')}</option>
        <option value="dark">{t('themeDark')}</option>
      </select>
    </label>
  )
}
