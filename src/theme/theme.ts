export type ThemeMode = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'file-press-theme'

export function readStoredTheme(): ThemeMode {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'light' || value === 'dark' || value === 'system') {
      return value
    }
  } catch {
    // ignore
  }
  return 'system'
}

export function storeTheme(mode: ThemeMode): void {
  try {
    localStorage.setItem(STORAGE_KEY, mode)
  } catch {
    // ignore
  }
}

export function resolveDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true
  if (mode === 'light') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function applyThemeClass(mode: ThemeMode): boolean {
  const dark = resolveDark(mode)
  document.documentElement.classList.toggle('dark', dark)
  return dark
}