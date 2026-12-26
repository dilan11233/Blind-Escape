import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
// index.html repeats this key and the lookup below so the first paint is correct.
const STORAGE_KEY = 'blind-escape.theme.v1'
const THEME_COLOR = { dark: '#080c0d', light: '#f3f7f5' }
const listeners = new Set<() => void>()

function savedTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  listeners.forEach(listener => listener())
}

/** Applies the saved theme, or follows the system until the user picks one. */
export function initTheme() {
  const system = window.matchMedia('(prefers-color-scheme: light)')
  const sync = () => apply(savedTheme() ?? (system.matches ? 'light' : 'dark'))
  sync()
  system.addEventListener('change', sync)
  window.addEventListener('storage', event => { if (event.key === STORAGE_KEY) sync() })
}

export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark'
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // The theme still changes for this visit when storage is unavailable.
  }
  apply(next)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme)
}
