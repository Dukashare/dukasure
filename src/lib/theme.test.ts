import assert from 'node:assert/strict'
import test from 'node:test'
import {
  readThemePreference,
  resolveTheme,
  saveThemePreference,
  THEME_STORAGE_KEY,
} from './theme.ts'

test('theme preference persists and restores supported selections', () => {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }

  saveThemePreference('dark', storage)
  assert.equal(values.get(THEME_STORAGE_KEY), 'dark')
  assert.equal(readThemePreference(storage), 'dark')
})

test('invalid, absent, or unavailable stored preference falls back to system', () => {
  assert.equal(readThemePreference({ getItem: () => 'sepia', setItem: () => undefined }), 'system')
  assert.equal(readThemePreference({ getItem: () => null, setItem: () => undefined }), 'system')
  assert.equal(readThemePreference({
    getItem: () => { throw new Error('storage unavailable') },
    setItem: () => undefined,
  }), 'system')
  assert.doesNotThrow(() => saveThemePreference('light', {
    getItem: () => null,
    setItem: () => { throw new Error('storage unavailable') },
  }))
})

test('system preference resolves from the operating system setting', () => {
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(resolveTheme('light', true), 'light')
  assert.equal(resolveTheme('dark', false), 'dark')
})
