import { ArrowRight, ArrowUpRight, Cpu, Footprints, Grid2X2, Radar } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { MazeArtwork } from '../components/MazeArtwork'
import type { GameMode } from '../types/game'

interface HomeProps {
  selectMode: (mode: GameMode) => void
  showHelp: () => void
}

const features = [
  { icon: Footprints, title: 'Navigate from an unknown cell', text: 'Follow the visible maze. Whether you hit a wall stays hidden until you scan.' },
  { icon: Radar, title: 'Read the signal', text: 'Scan for adjacent walls and review what happened since your previous scan.' },
  { icon: Grid2X2, title: 'Narrow the possibilities', text: 'Mark the cells you think you occupy, or watch the AI search its own belief state.' },
]

export function Home({ selectMode, showHelp }: HomeProps) {
  const reducedMotion = useReducedMotion()
  return (
    <main className="shell home">
      <section className="hero">
        <MazeArtwork />
        <motion.div className="hero-copy" initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="eyebrow"><span className="signal-dot" /> A MAZE OF UNCERTAINTY</div>
          <h1>Blind Escape<span>.</span></h1>
          <p className="hero-subtitle">Where Am I?</p>
          <p className="hero-description">The maze is visible, but your location is a mystery. Use limited scans and a little deduction to find the real exit before your moves run out.</p>
          <div className="flex flex-wrap gap-3">
            <button className="button primary" onClick={() => selectMode('player')}>Play Game <ArrowRight size={17} /></button>
            <button className="button secondary" onClick={() => selectMode('ai')}><Cpu size={17} /> AI Mode</button>
          </div>
        </motion.div>
        <div className="hero-foot"><span><i /> POSITION UNKNOWN</span><button className="text-button" onClick={showHelp}>How to play <ArrowUpRight size={14} /></button></div>
      </section>
      <section className="protocol" aria-labelledby="protocol-title">
        <div className="section-heading">
          <h2 id="protocol-title">Survival protocol</h2>
          <div className="heading-line" />
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article className="feature-card" key={title}>
              <span className="feature-icon"><Icon size={20} strokeWidth={1.7} /></span>
              <div><h3>{title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
