import { ArrowRight, ArrowUpRight, BookOpen, Cpu, Footprints, Grid2X2, Radar } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { MazeArtwork } from '../components/MazeArtwork'
import type { GameMode } from '../types/game'
import { t, useLanguage } from '../state/language'

interface HomeProps {
  selectMode: (mode: GameMode) => void
  showHelp: () => void
  showReadme: () => void
}

export function Home({ selectMode, showHelp, showReadme }: HomeProps) {
  useLanguage()
  const reducedMotion = useReducedMotion()
  const features = [
    { icon: Footprints, title: t('featureNavigateTitle'), text: t('featureNavigateText') },
    { icon: Radar, title: t('featureSignalTitle'), text: t('featureSignalText') },
    { icon: Grid2X2, title: t('featurePossibilityTitle'), text: t('featurePossibilityText') },
  ]
  return (
    <main className="shell home">
      <section className="hero">
        <MazeArtwork />
        <motion.div className="hero-copy" initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="eyebrow"><span className="signal-dot" /> {t('uncertaintyMaze')}</div>
          <h1>Blind Escape<span>.</span></h1>
          <p className="hero-subtitle">{t('whereAmI')}</p>
          <p className="hero-description">{t('heroDescription')}</p>
          <div className="flex flex-wrap gap-3">
            <button className="button primary" onClick={() => selectMode('player')}>{t('playGame')} <ArrowRight size={17} /></button>
            <button className="button secondary" onClick={() => selectMode('ai')}><Cpu size={17} /> {t('aiMode')}</button>
          </div>
        </motion.div>
        <div className="hero-foot"><span><i /> {t('positionUnknown')}</span><button className="text-button" onClick={showHelp}>{t('howToPlay')} <ArrowUpRight size={14} /></button></div>
      </section>
      <section className="protocol" aria-labelledby="protocol-title">
        <div className="section-heading">
          <h2 id="protocol-title">{t('survivalProtocol')}</h2>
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
        <div className="home-doc-link">
          <button className="text-button" onClick={showReadme}>
            <BookOpen size={14} /> {t('projectReadme')}
          </button>
        </div>
      </section>
    </main>
  )
}
