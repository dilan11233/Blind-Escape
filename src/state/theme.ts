// Koyu/açık tema seçimi
import { useSyncExternalStore } from 'react'

type Theme = 'light' | 'dark'
// index.html aynı anahtarı kullanır
const STORAGE_KEY = 'blind-escape.theme.v1'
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
  listeners.forEach(listener => listener())
}

// Kayıtlı temayı uygular, yoksa sistem temasını izler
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
    // Depolama kapalıysa tema yalnızca bu ziyaret için değişir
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
