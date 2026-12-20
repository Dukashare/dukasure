;(() => {
  const key = 'dukasure-theme-preference'
  const root = document.documentElement
  let preference = 'system'

  try {
    const saved = window.localStorage.getItem(key)
    if (saved === 'system' || saved === 'light' || saved === 'dark') preference = saved
  } catch {
    // Light remains the default when storage is disabled.
  }

  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)')?.matches ?? false
  root.dataset.themePreference = preference
  root.dataset.theme = preference === 'system' ? (prefersDark ? 'dark' : 'light') : preference
  root.classList.toggle('dark', root.dataset.theme === 'dark')
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    root.dataset.theme === 'dark' ? '#090E1A' : '#080B31',
  )
})()
