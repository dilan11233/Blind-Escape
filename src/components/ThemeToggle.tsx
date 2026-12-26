import { Moon, Sun } from 'lucide-react'
import { toggleTheme, useTheme } from '../state/theme'

export function ThemeToggle() {
  const next = useTheme() === 'dark' ? 'light' : 'dark'
  const label = 'Switch to ' + next + ' mode'
  return <button className="theme-toggle" onClick={toggleTheme} aria-label={label} title={label}>
    {next === 'light' ? <Sun size={17} /> : <Moon size={17} />}
  </button>
}
