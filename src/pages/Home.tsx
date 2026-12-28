// Ana sayfa
import { ArrowRight, ArrowUpRight, BookOpen } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import boots from '../assets/scene/boots.svg'
import compass from '../assets/scene/compass.svg'
import map from '../assets/scene/map.svg'
import orb from '../assets/scene/orb.svg'
import { DungeonScene } from '../components/DungeonScene'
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
    { art: boots, title: t('featureNavigateTitle'), text: t('featureNavigateText') },
    { art: compass, title: t('featureSignalTitle'), text: t('featureSignalText') },
    { art: map, title: t('featurePossibilityTitle'), text: t('featurePossibilityText') },
  ]
  return (
    <main className="home">
      <section className="hero scene-dark">
        <DungeonScene />
        <div className="shell"><motion.div className="hero-copy" initial={reducedMotion ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <div className="eyebrow"><span className="signal-dot" /> {t('uncertaintyMaze')}</div>
          <h1 lang="en">Blind Escape<span>.</span></h1>
          <p className="hero-subtitle">{t('whereAmI')}</p>
          <p className="hero-description">{t('heroDescription')}</p>
          <div className="flex flex-wrap gap-3">
            <button className="button primary" onClick={() => selectMode('player')}>{t('playGame')} <ArrowRight size={17} /></button>
            <button className="button secondary" onClick={() => selectMode('ai')}><img src={orb} width={24} height={24} alt="" /> {t('aiMode')}</button>
          </div>
        </motion.div></div>
        <div className="hero-foot"><div className="shell"><span><i /> {t('positionUnknown')}</span><button className="text-button" onClick={showReadme}><BookOpen size={14} /> {t('projectReadme')}</button><button className="text-button" onClick={showHelp}>{t('howToPlay')} <ArrowUpRight size={14} /></button></div></div>
      </section>
      <section className="shell protocol" aria-labelledby="protocol-title">
        <div className="section-heading">
          <h2 id="protocol-title">{t('survivalProtocol')}</h2>
        </div>
        <div className="feature-grid">
          {features.map(({ art, title, text }, index) => (
            <article className="note" key={title}>
              <img src={art} alt="" />
              <div><h3><span>{index + 1}.</span> {title}</h3><p>{text}</p></div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
