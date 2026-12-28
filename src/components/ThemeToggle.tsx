import { Moon, Sun } from 'lucide-react'
import { say, useLanguage } from '../state/language'
import { toggleTheme, useTheme } from '../state/theme'

export function ThemeToggle() {
  useLanguage()
  const next = useTheme() === 'dark' ? 'light' : 'dark'
  const label = next === 'dark' ? say('Koyu temaya geç', 'Switch to dark mode') : say('Açık temaya geç', 'Switch to light mode')
  return <button className="theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
    {next === 'light' ? <Sun size={17} /> : <Moon size={17} />}
  </button>
}
