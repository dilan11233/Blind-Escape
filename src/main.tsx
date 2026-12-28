import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { BarChart3, CircleHelp, ScanLine } from 'lucide-react'
import { MotionConfig } from 'framer-motion'
import { Difficulty } from './pages/Difficulty'
import { Game } from './pages/Game'
import { Help } from './pages/Help'
import { Home } from './pages/Home'
import hero from './assets/mascot/hero.webp'
import { Readme } from './pages/Readme'
import { Results } from './pages/Results'
import { Statistics } from './pages/Statistics'
import { ThemeToggle } from './components/ThemeToggle'
import { initTheme } from './state/theme'
import { initLanguage, t, useLanguage } from './state/language'
import { LanguageToggle } from './components/LanguageToggle'
import { useGame } from './state/useGame'
import type { GameMode } from './types/game'
import './styles.css'

const routes = ['home', 'player', 'ai', 'game', 'results', 'help', 'readme', 'statistics'] as const
type Route = (typeof routes)[number]

function readRoute(): Route {
  const hash = window.location.hash.slice(1)
  return routes.find(route => route === hash) ?? 'home'
}

function navigate(route: Route) {
  window.location.hash = route
}

function App() {
  useLanguage()
  const game = useGame()
  const { view, falling, getResult, setRunning } = game
  const [page, setPage] = useState(readRoute)
  useEffect(() => {
    const handler = () => setPage(readRoute())
    window.addEventListener('hashchange', handler)
    return () => window.removeEventListener('hashchange', handler)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (page !== 'game') setRunning(false)
  }, [page, setRunning])
  useEffect(() => {
    if (page === 'game' && view && view.status !== 'playing' && !falling) navigate('results')
  }, [page, view, falling])

  const home = () => navigate('home')
  const mode = (value: GameMode) => navigate(value)
  const help = () => navigate('help')
  const readme = () => navigate('readme')
  const statistics = () => navigate('statistics')
  const result = page === 'results' ? getResult() : null
  let content
  if (page === 'player' || page === 'ai') {
    const selectedMode = page
    content = <Difficulty mode={selectedMode} back={home} start={config => {
      game.start(config, selectedMode)
      navigate('game')
    }} />
  } else if (page === 'game' && view) {
    content = <Game game={game} />
  } else if (page === 'results' && result) {
    content = <Results key={result.id} result={result} replay={mode} statistics={statistics} />
  } else if (page === 'help') {
    content = <Help back={home} play={mode} />
  } else if (page === 'readme') {
    content = <Readme back={home} />
  } else if (page === 'statistics') {
    content = <Statistics goHome={home} />
  } else {
    content = <Home selectMode={mode} showHelp={help} showReadme={readme} />
  }

  return <MotionConfig reducedMotion="user">
    <header className="topbar">
      <div className="shell topbar-inner">
        <a className="brand" href="#home">
          {page === 'home'
            ? <img src={hero} alt="" width={34} height={34} className="object-contain" draggable={false} />
            : <span className="brand-icon"><ScanLine size={20} strokeWidth={1.8} /></span>}
          BLIND<span>ESCAPE</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#help" aria-current={page === 'help' ? 'page' : undefined}><CircleHelp size={16} /> {t('howToPlay')}</a>
          <a href="#statistics" aria-current={page === 'statistics' ? 'page' : undefined}><BarChart3 size={16} /> {t('statistics')}</a>
          <ThemeToggle />
          <LanguageToggle />
        </nav>
      </div>
    </header>
    {content}
  </MotionConfig>
}

initTheme()
initLanguage()
createRoot(document.getElementById('root')!).render(<App />)
